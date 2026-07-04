"use client";

import React, { useState, useEffect } from "react";
import { Folder, FolderPlus, Plus, Search, Star, Trash2, Copy, Download, Upload, Share2 } from "lucide-react";

export interface SavedPrompt {
  id: string;
  title: string;
  prompt: string;
  folder: string;
  isFavorite: boolean;
  timestamp: number;
}

interface AIPromptLibraryProps {
  onSelectPrompt: (promptText: string) => void;
}

export function AIPromptLibrary({ onSelectPrompt }: AIPromptLibraryProps) {
  const [prompts, setPrompts] = useState<SavedPrompt[]>([]);
  const [folders, setFolders] = useState<string[]>(["General", "Code", "Writing", "Creative"]);
  const [search, setSearch] = useState("");
  const [selectedFolder, setSelectedFolder] = useState("All");
  
  // Modals / Inputs
  const [newPromptTitle, setNewPromptTitle] = useState("");
  const [newPromptText, setNewPromptText] = useState("");
  const [newPromptFolder, setNewPromptFolder] = useState("General");
  const [newFolderName, setNewFolderName] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showFolderModal, setShowFolderModal] = useState(false);

  useEffect(() => {
    const rawP = localStorage.getItem("utool_saved_prompts");
    const rawF = localStorage.getItem("utool_prompt_folders");
    if (rawP) setPrompts(JSON.parse(rawP));
    if (rawF) setFolders(JSON.parse(rawF));
  }, []);

  const saveToStorage = (updatedPrompts: SavedPrompt[], updatedFolders?: string[]) => {
    localStorage.setItem("utool_saved_prompts", JSON.stringify(updatedPrompts));
    if (updatedFolders) {
      localStorage.setItem("utool_prompt_folders", JSON.stringify(updatedFolders));
    }
  };

  const handleAddPrompt = () => {
    if (!newPromptTitle || !newPromptText) return;
    const newP: SavedPrompt = {
      id: crypto.randomUUID(),
      title: newPromptTitle,
      prompt: newPromptText,
      folder: newPromptFolder,
      isFavorite: false,
      timestamp: Date.now()
    };
    const updated = [newP, ...prompts];
    setPrompts(updated);
    saveToStorage(updated);
    setNewPromptTitle("");
    setNewPromptText("");
    setShowAddModal(false);
  };

  const handleAddFolder = () => {
    if (!newFolderName || folders.includes(newFolderName)) return;
    const updated = [...folders, newFolderName];
    setFolders(updated);
    saveToStorage(prompts, updated);
    setNewFolderName("");
    setShowFolderModal(false);
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = prompts.filter(p => p.id !== id);
    setPrompts(updated);
    saveToStorage(updated);
  };

  const handleDuplicate = (prompt: SavedPrompt, e: React.MouseEvent) => {
    e.stopPropagation();
    const dupe: SavedPrompt = {
      ...prompt,
      id: crypto.randomUUID(),
      title: `${prompt.title} (Copy)`,
      timestamp: Date.now()
    };
    const updated = [dupe, ...prompts];
    setPrompts(updated);
    saveToStorage(updated);
  };

  const handleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = prompts.map(p => p.id === id ? { ...p, isFavorite: !p.isFavorite } : p);
    setPrompts(updated);
    saveToStorage(updated);
  };

  const handleShare = (prompt: SavedPrompt, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(prompt.prompt);
    alert(`Copied prompt "${prompt.title}" code to clipboard for sharing!`);
  };

  // Import / Export
  const handleExport = () => {
    const data = JSON.stringify({ prompts, folders });
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "utool_prompts_export.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target?.result as string);
        if (Array.isArray(imported.prompts)) {
          const mergedPrompts = [...imported.prompts, ...prompts];
          // De-duplicate by title/prompt
          const uniqueMap = new Map(mergedPrompts.map(p => [p.prompt, p]));
          const unique = Array.from(uniqueMap.values());
          
          let mergedFolders = folders;
          if (Array.isArray(imported.folders)) {
            mergedFolders = Array.from(new Set([...folders, ...imported.folders]));
          }

          setPrompts(unique);
          setFolders(mergedFolders);
          saveToStorage(unique, mergedFolders);
          alert("Prompts imported successfully!");
        }
      } catch (err) {
        alert("Failed to parse prompt import file.");
      }
    };
    reader.readAsText(file);
  };

  const filtered = prompts.filter(p => {
    const matchesSearch = p.title.toLowerCase().includes(search.toLowerCase()) || p.prompt.toLowerCase().includes(search.toLowerCase());
    const matchesFolder = selectedFolder === "All" || (selectedFolder === "Favorites" ? p.isFavorite : p.folder === selectedFolder);
    return matchesSearch && matchesFolder;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Star className="h-4.5 w-4.5 text-primary" />
          <span className="text-xs font-bold text-foreground">Prompt Library</span>
        </div>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={handleExport}
            className="p-1.5 hover:bg-muted text-muted-foreground rounded-lg"
            title="Export Prompts"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
          <label className="p-1.5 hover:bg-muted text-muted-foreground rounded-lg cursor-pointer" title="Import Prompts">
            <Upload className="h-3.5 w-3.5" />
            <input type="file" accept=".json" onChange={handleImport} className="hidden" />
          </label>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search saved prompts..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-8.5 pr-3 py-2 text-xs border border-border bg-muted/20 rounded-xl focus:outline-none focus:border-primary"
        />
      </div>

      {/* Folders List */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          onClick={() => setSelectedFolder("All")}
          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
            selectedFolder === "All" ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:bg-muted/80"
          }`}
        >
          All
        </button>
        <button
          type="button"
          onClick={() => setSelectedFolder("Favorites")}
          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 ${
            selectedFolder === "Favorites" ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:bg-muted/80"
          }`}
        >
          <Star className="h-2.5 w-2.5" /> Favorites
        </button>
        {folders.map(f => (
          <button
            key={f}
            type="button"
            onClick={() => setSelectedFolder(f)}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 ${
              selectedFolder === f ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            <Folder className="h-2.5 w-2.5" /> {f}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setShowFolderModal(true)}
          className="p-1 bg-muted hover:bg-muted/80 rounded-lg"
          title="Add Folder"
        >
          <FolderPlus className="h-3 w-3" />
        </button>
      </div>

      {/* Prompts list */}
      <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <div className="text-[10px] text-muted-foreground text-center py-6">No prompts saved yet. Click Add to save your first prompt.</div>
        ) : (
          filtered.map(p => (
            <div
              key={p.id}
              onClick={() => onSelectPrompt(p.prompt)}
              className="p-2.5 border border-border hover:border-primary/20 bg-card hover:bg-primary/5 rounded-xl transition-all duration-150 cursor-pointer space-y-1.5 group relative"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-foreground truncate max-w-[120px]">{p.title}</span>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={(e) => handleFavorite(p.id, e)} className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-warning">
                    <Star className={`h-3 w-3 ${p.isFavorite ? "fill-warning text-warning" : ""}`} />
                  </button>
                  <button onClick={(e) => handleDuplicate(p, e)} className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-primary">
                    <Copy className="h-3 w-3" />
                  </button>
                  <button onClick={(e) => handleShare(p, e)} className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-success">
                    <Share2 className="h-3 w-3" />
                  </button>
                  <button onClick={(e) => handleDelete(p.id, e)} className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-error">
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
              <p className="text-[10px] text-muted-foreground line-clamp-2 leading-relaxed">
                {p.prompt}
              </p>
            </div>
          ))
        )}
      </div>

      <button
        type="button"
        onClick={() => setShowAddModal(true)}
        className="w-full py-2 bg-muted hover:bg-muted/80 text-xs font-bold text-foreground border border-dashed border-border rounded-xl flex items-center justify-center gap-1.5 transition-all duration-150"
      >
        <Plus className="h-3.5 w-3.5" />
        <span>Save New Custom Prompt</span>
      </button>

      {/* Add Folder Modal */}
      {showFolderModal && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-popover border border-border p-5 rounded-2xl w-full max-w-sm space-y-4">
            <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">Create Custom Folder</h4>
            <input
              type="text"
              placeholder="Folder name..."
              value={newFolderName}
              onChange={e => setNewFolderName(e.target.value)}
              className="w-full p-2.5 text-xs border border-border bg-muted/20 rounded-xl"
            />
            <div className="flex justify-end gap-2 text-xs font-semibold">
              <button onClick={() => setShowFolderModal(false)} className="px-3 py-2 bg-muted rounded-xl hover:bg-muted/80">Cancel</button>
              <button onClick={handleAddFolder} className="px-4 py-2 bg-primary text-white rounded-xl">Create</button>
            </div>
          </div>
        </div>
      )}

      {/* Add Prompt Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-popover border border-border p-5 rounded-2xl w-full max-w-md space-y-4">
            <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">Save New Custom Prompt</h4>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Title (e.g. Code Reviewer)"
                value={newPromptTitle}
                onChange={e => setNewPromptTitle(e.target.value)}
                className="w-full p-2.5 text-xs border border-border bg-muted/20 rounded-xl"
              />
              <textarea
                placeholder="Prompt content..."
                rows={4}
                value={newPromptText}
                onChange={e => setNewPromptText(e.target.value)}
                className="w-full p-2.5 text-xs border border-border bg-muted/20 rounded-xl resize-none"
              />
              <select
                value={newPromptFolder}
                onChange={e => setNewPromptFolder(e.target.value)}
                className="w-full p-2.5 text-xs border border-border bg-muted/20 rounded-xl"
              >
                {folders.map(f => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 text-xs font-semibold">
              <button onClick={() => setShowAddModal(false)} className="px-3 py-2 bg-muted rounded-xl hover:bg-muted/80">Cancel</button>
              <button onClick={handleAddPrompt} className="px-4 py-2 bg-primary text-white rounded-xl">Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
