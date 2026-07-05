// src/components/developer/Search.tsx

import React from "react";
import { Search as SearchIcon } from "lucide-react";

interface DeveloperSearchProps {
  query: string;
  setQuery: (query: string) => void;
}

export function DeveloperSearch({ query, setQuery }: DeveloperSearchProps) {
  return (
    <div className="relative w-full">
      <SearchIcon className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        type="text"
        placeholder="Fuzzy search developer tools..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="w-full pl-10 pr-4 py-2 text-sm bg-muted/40 border border-border/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all text-foreground"
      />
    </div>
  );
}
