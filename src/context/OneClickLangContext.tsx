"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

export type OneClickLang = "en" | "hi" | "bn";

export interface OneClickCopy {
  login: string;
  all: string;
  why: string;
  help: string;
  blog: string;
  heroBefore: string;
  heroFull: string;
  heroP: string;
  ph: string;
  search: string;
  spotH: string;
  spotS: string;
  tryBtn: string;
  pause: string;
  play: string;
  bigH: string;
  bigS: string;
  favH: string;
  favS: string;
  recH: string;
  recS: string;
  allH: string;
  everything: string;
  open: string;
  bestMatch: string;
  searching: string;
  searchingFor: (q: string) => string;
  cnt: (n: number, q: string) => string;
  rdy: (n: number) => string;
  emptyTitle: (q: string) => string;
  emptySub: string;
  trust: [string, string][];
  helpTitle: string;
  helpP1: string;
  helpP2: string;
  helpSearch: string;
  helpContact: string;
  dropTitle: string;
  dropSub: string;
  pdfFound: string;
  photoFound: string;
  whatDo: string;
  cancel: string;
  tryPrefix: string;
}

const COPY: Record<OneClickLang, OneClickCopy> = {
  en: {
    login: "Log in",
    all: "All tools",
    why: "Why UTool",
    help: "Help",
    blog: "Blog",
    heroBefore: "What do you want to ",
    heroFull: "What do you want to do?",
    heroP:
      "Just type it. Merge a PDF, shrink a photo, fix some text. No sign-up, no searching other sites.",
    ph: "Try: join PDFs",
    search: "Search",
    spotH: "Discover what you can do",
    spotS: "Tools rotate here. Tap any one to try it.",
    tryBtn: "Try it now →",
    pause: "Pause",
    play: "Play",
    bigH: "Most-used, one click away",
    bigS: "Tap one and you’re working in seconds.",
    favH: "Your favourites",
    favS: "Tools you starred.",
    recH: "Pick up where you left off",
    recS: "Your recent tools.",
    allH: "All tools",
    everything: "Everything",
    open: "Open",
    bestMatch: "★ Best match",
    searching: "Searching…",
    searchingFor: (q) => `Searching for “${q}”`,
    cnt: (n, q) => `${n} result${n === 1 ? "" : "s"} for “${q}”`,
    rdy: (n) => `${n} tools ready to use`,
    emptyTitle: (q) => `Nothing found for “${q}”.`,
    emptySub: "Try a simpler word like “pdf”, “photo” or “text”.",
    trust: [
      [
        "Your files stay with you",
        "Core PDF, photo, and text tools run right in your browser. Cloud-assisted AI and OCR tools are clearly labeled.",
      ],
      [
        "Free, no account",
        "Open a core tool and use it right away. No login wall, no forced email, no trial trap.",
      ],
      [
        "Plain language",
        "Tools are named for what you want done, with the same simple 3 steps: add, do it, get your result.",
      ],
    ],
    helpTitle: "Not sure where to start?",
    helpP1:
      "Type what you want in the big box at the top, like “make photo smaller”. We’ll show the right tool.",
    helpP2: "Each tool has 3 steps: add, do it, get your result.",
    helpSearch: "Take me to the search",
    helpContact: "Contact us",
    dropTitle: "Drop your file anywhere",
    dropSub: "We’ll show what you can do with it",
    pdfFound: "PDF found",
    photoFound: "Photo found",
    whatDo: "What would you like to do?",
    cancel: "Cancel",
    tryPrefix: "Try:",
  },
  hi: {
    login: "लॉग इन",
    all: "सभी टूल",
    why: "UTool क्यों",
    help: "मदद",
    blog: "ब्लॉग",
    heroBefore: "",
    heroFull: "आप क्या करना चाहते हैं?",
    heroP:
      "बस लिखिए। PDF जोड़ें, फोटो छोटी करें, टेक्स्ट ठीक करें। न साइन-अप, न दूसरी साइट पर खोज।",
    ph: "लिखिए: PDF जोड़ें",
    search: "खोजें",
    spotH: "देखिए आप क्या-क्या कर सकते हैं",
    spotS: "टूल यहाँ बदलते रहते हैं। किसी पर भी टैप करें।",
    tryBtn: "अभी आज़माएँ →",
    pause: "रोकें",
    play: "चलाएँ",
    bigH: "सबसे ज़्यादा इस्तेमाल होने वाले",
    bigS: "एक टैप और काम शुरू।",
    favH: "आपके पसंदीदा",
    favS: "जिन टूल पर आपने स्टार लगाया।",
    recH: "जहाँ छोड़ा था, वहीं से",
    recS: "आपके हाल के टूल।",
    allH: "सभी टूल",
    everything: "सब कुछ",
    open: "खोलें",
    bestMatch: "★ सबसे सही",
    searching: "खोज रहे हैं…",
    searchingFor: (q) => `“${q}” के लिए खोज रहे हैं`,
    cnt: (n, q) => `“${q}” के लिए ${n} नतीजे`,
    rdy: (n) => `${n} टूल इस्तेमाल के लिए तैयार`,
    emptyTitle: (q) => `“${q}” के लिए कुछ नहीं मिला।`,
    emptySub: "“pdf”, “photo” या “text” जैसा आसान शब्द लिखें।",
    trust: [
      [
        "आपकी फ़ाइलें आपके पास रहती हैं",
        "मुख्य PDF, फोटो और टेक्स्ट टूल आपके ब्राउज़र में ही चलते हैं। AI/OCR टूल स्पष्ट रूप से लेबल किए गए हैं।",
      ],
      [
        "मुफ़्त, बिना अकाउंट",
        "टूल खोलिए और इस्तेमाल कीजिए। न लॉगिन, न ईमेल।",
      ],
      [
        "आसान भाषा",
        "टूल के नाम वही हैं जो आप करना चाहते हैं — जोड़ें, करें और डाउनलोड करें।",
      ],
    ],
    helpTitle: "कहाँ से शुरू करें?",
    helpP1:
      "ऊपर बड़े बॉक्स में लिखें कि आप क्या करना चाहते हैं, जैसे “compress image”। हम सही टूल दिखा देंगे।",
    helpP2: "हर टूल में 3 आसान कदम हैं: जोड़ें, करें, और परिणाम पाएँ।",
    helpSearch: "सर्च पर ले जाएँ",
    helpContact: "संपर्क करें",
    dropTitle: "फ़ाइल कहीं भी छोड़ें",
    dropSub: "हम दिखाएँगे कि आप इससे क्या कर सकते हैं",
    pdfFound: "PDF मिली",
    photoFound: "फ़ोटो मिली",
    whatDo: "आप क्या करना चाहते हैं?",
    cancel: "रद्द करें",
    tryPrefix: "आज़माएँ:",
  },
  bn: {
    login: "লগ ইন",
    all: "সব টুল",
    why: "কেন UTool",
    help: "সাহায্য",
    blog: "ব্লগ",
    heroBefore: "",
    heroFull: "আপনি কী করতে চান?",
    heroP:
      "শুধু লিখুন। PDF জোড়া দিন, ছবি ছোট করুন, লেখা ঠিক করুন। সাইন-আপ লাগবে না, অন্য সাইটে খুঁজতে হবে না।",
    ph: "লিখুন: PDF জোড়া",
    search: "খুঁজুন",
    spotH: "দেখুন আপনি কী কী করতে পারেন",
    spotS: "টুলগুলো এখানে বদলাতে থাকে। যেকোনোটিতে ট্যাপ করুন।",
    tryBtn: "এখনই ব্যবহার করুন →",
    pause: "থামান",
    play: "চালু করুন",
    bigH: "সবচেয়ে বেশি ব্যবহৃত",
    bigS: "এক ট্যাপেই কাজ শুরু।",
    favH: "আপনার পছন্দের",
    favS: "যেসব টুলে স্টার দিয়েছেন।",
    recH: "যেখানে থেমেছিলেন সেখান থেকে",
    recS: "আপনার সাম্প্রতিক টুল।",
    allH: "সব টুল",
    everything: "সব কিছু",
    open: "খুলুন",
    bestMatch: "★ সেরা মিল",
    searching: "খোঁজা হচ্ছে…",
    searchingFor: (q) => `“${q}”-এর জন্য খোঁজা হচ্ছে`,
    cnt: (n, q) => `“${q}”-এর জন্য ${n}টি ফলাফল`,
    rdy: (n) => `${n}টি টুল ব্যবহারের জন্য তৈরি`,
    emptyTitle: (q) => `“${q}”-এর জন্য কিছু পাওয়া যায়নি।`,
    emptySub: "“pdf”, “photo” বা “text” এর মতো সহজ শব্দ লিখুন।",
    trust: [
      [
        "আপনার ফাইল আপনার কাছেই থাকে",
        "মূল PDF, ছবি ও লেখা আপনার ব্রাউজারেই প্রসেস হয়। AI/OCR টুল স্পষ্টভাবে উল্লেখ করা আছে।",
      ],
      [
        "বিনামূল্যে, অ্যাকাউন্ট ছাড়া",
        "টুল খুলুন আর ব্যবহার করুন। লগইন বা ইমেল লাগে না।",
      ],
      [
        "সহজ ভাষা",
        "টুলের নাম আপনি যা করতে চান ঠিক সেটাই — যোগ করুন, করুন, ফলাফল নিন।",
      ],
    ],
    helpTitle: "কোথা থেকে শুরু করবেন?",
    helpP1:
      "উপরের বড় বক্সে লিখুন আপনি কী করতে চান, যেমন “compress image”। আমরা সঠিক টুল দেখিয়ে দেব।",
    helpP2: "প্রতিটি টুলে ৩টি সহজ ধাপ: যোগ করুন, করুন, ফলাফল নিন।",
    helpSearch: "সার্চে নিয়ে যান",
    helpContact: "যোগাযোগ করুন",
    dropTitle: "ফাইল যেকোনো জায়গায় ছাড়ুন",
    dropSub: "আপনি এটি দিয়ে কী করতে পারেন আমরা দেখাব",
    pdfFound: "PDF পাওয়া গেছে",
    photoFound: "ছবি পাওয়া গেছে",
    whatDo: "আপনি কী করতে চান?",
    cancel: "বাতিল করুন",
    tryPrefix: "চেষ্টা করুন:",
  },
};

export const CATEGORY_LABELS: Record<OneClickLang, Record<string, string>> = {
  en: {},
  hi: {
    All: "सब कुछ",
    PDF: "PDF",
    Image: "तस्वीरें",
    Text: "टेक्स्ट",
    Developer: "डेवलपर",
    Security: "सुरक्षा",
    Media: "मीडिया",
    AI: "AI",
  },
  bn: {
    All: "সব কিছু",
    PDF: "PDF",
    Image: "ছবি",
    Text: "লেখা",
    Developer: "ডেভেলপার",
    Security: "নিরাপত্তা",
    Media: "মিডিয়া",
    AI: "AI",
  },
};

interface LangContextValue {
  lang: OneClickLang;
  setLang: (l: OneClickLang) => void;
  t: OneClickCopy;
  catLabel: (cat: string) => string;
}

const OneClickLangContext = createContext<LangContextValue | undefined>(undefined);

export function OneClickLangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<OneClickLang>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("ut_lang") as OneClickLang | null;
      if (saved === "en" || saved === "hi" || saved === "bn") {
        setLangState(saved);
        document.documentElement.lang = saved;
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setLang = (next: OneClickLang) => {
    setLangState(next);
    try {
      localStorage.setItem("ut_lang", next);
      document.documentElement.lang = next;
    } catch {
      // Ignore storage errors
    }
  };

  const catLabel = (cat: string) => {
    if (cat === "All") return COPY[lang].everything;
    return CATEGORY_LABELS[lang][cat] || cat;
  };

  return (
    <OneClickLangContext.Provider value={{ lang, setLang, t: COPY[lang], catLabel }}>
      {children}
    </OneClickLangContext.Provider>
  );
}

export function useOneClickLang() {
  const ctx = useContext(OneClickLangContext);
  if (!ctx) {
    return {
      lang: "en" as OneClickLang,
      setLang: () => {},
      t: COPY.en,
      catLabel: (c: string) => (c === "All" ? "Everything" : c),
    };
  }
  return ctx;
}
