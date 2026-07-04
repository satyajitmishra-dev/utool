import { get, set } from "idb-keyval";
import { auth, db } from "@/config/firebase";
import { collection, doc, writeBatch, deleteDoc, setDoc, getDocs, query, orderBy } from "firebase/firestore";

const LOCAL_HISTORY_KEY = "utool_ai_history_list";

export interface AIHistoryItem {
  id: string;
  toolId: string;
  prompt: string;
  inputs: Record<string, any>;
  output: string;
  timestamp: number;
  executionTime: number;
  provider: string;
  model: string;
  creditsUsed: number;
  files?: { name: string; size: number; type: string }[];
  isFavorite?: boolean;
  synced?: boolean;
}

/**
 * Get all history items from local cache
 */
export async function getLocalHistory(): Promise<AIHistoryItem[]> {
  try {
    const list = await get<AIHistoryItem[]>(LOCAL_HISTORY_KEY);
    return list || [];
  } catch (err) {
    console.error("Failed to read local history:", err);
    return [];
  }
}

/**
 * Saves history locally and triggers sync to Firebase in the background
 */
export async function saveHistoryItem(item: AIHistoryItem): Promise<void> {
  const localList = await getLocalHistory();
  
  // Prepend to show newest first
  const updatedList = [item, ...localList];
  await set(LOCAL_HISTORY_KEY, updatedList);

  // Sync to Firebase if authenticated
  if (auth.currentUser) {
    try {
      const uid = auth.currentUser.uid;
      const docRef = doc(db, "users", uid, "ai_history", item.id);
      await setDoc(docRef, { ...item, synced: true });
      
      // Update local status as synced
      item.synced = true;
      await set(LOCAL_HISTORY_KEY, [item, ...localList.filter(i => i.id !== item.id)]);
    } catch (err) {
      console.warn("Firestore sync failed (offline?), will sync later:", err);
    }
  }
}

/**
 * Delete a history item
 */
export async function deleteHistoryItem(id: string): Promise<void> {
  const localList = await getLocalHistory();
  const updatedList = localList.filter(item => item.id !== id);
  await set(LOCAL_HISTORY_KEY, updatedList);

  if (auth.currentUser) {
    try {
      const uid = auth.currentUser.uid;
      const docRef = doc(db, "users", uid, "ai_history", id);
      await deleteDoc(docRef);
    } catch (err) {
      console.error("Failed to delete from Firestore:", err);
    }
  }
}

/**
 * Toggle favorite status
 */
export async function toggleFavoriteHistoryItem(id: string): Promise<void> {
  const localList = await getLocalHistory();
  const updatedList = localList.map(item => {
    if (item.id === id) {
      return { ...item, isFavorite: !item.isFavorite, synced: false };
    }
    return item;
  });
  await set(LOCAL_HISTORY_KEY, updatedList);

  const updatedItem = updatedList.find(i => i.id === id);
  if (auth.currentUser && updatedItem) {
    try {
      const uid = auth.currentUser.uid;
      const docRef = doc(db, "users", uid, "ai_history", id);
      await setDoc(docRef, { ...updatedItem, synced: true });
    } catch (err) {
      console.error("Failed to update favorite in Firestore:", err);
    }
  }
}

/**
 * Synchronize local offline records with Firestore
 */
export async function syncHistoryWithServer(): Promise<void> {
  if (!auth.currentUser || !window.navigator.onLine) return;

  try {
    const uid = auth.currentUser.uid;
    const localList = await getLocalHistory();
    
    // 1. Fetch remote history to merge
    const q = query(collection(db, "users", uid, "ai_history"), orderBy("timestamp", "desc"));
    const snapshot = await getDocs(q);
    const remoteList: AIHistoryItem[] = [];
    
    snapshot.forEach(doc => {
      remoteList.push(doc.data() as AIHistoryItem);
    });

    // 2. Identify local-only unsynced modifications
    const unsyncedItems = localList.filter(item => !item.synced);
    
    if (unsyncedItems.length > 0) {
      const batch = writeBatch(db);
      for (const item of unsyncedItems) {
        const docRef = doc(db, "users", uid, "ai_history", item.id);
        batch.set(docRef, { ...item, synced: true });
      }
      await batch.commit();
    }

    // 3. Merge lists: use local list as base, append any remote-only items
    const localMap = new Map(localList.map(i => [i.id, i]));
    const mergedList = [...localList];

    for (const remoteItem of remoteList) {
      if (!localMap.has(remoteItem.id)) {
        mergedList.push({ ...remoteItem, synced: true });
      } else {
        // Resolve conflicts (favor favorite status or newer timestamp)
        const localItem = localMap.get(remoteItem.id)!;
        if (remoteItem.isFavorite !== localItem.isFavorite) {
          localItem.isFavorite = remoteItem.isFavorite || localItem.isFavorite;
        }
      }
    }

    // Sort descending by timestamp
    mergedList.sort((a, b) => b.timestamp - a.timestamp);

    // Save back to local cache
    await set(LOCAL_HISTORY_KEY, mergedList);
  } catch (err) {
    console.error("History synchronization failed:", err);
  }
}
