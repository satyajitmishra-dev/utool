"use client";

import React, { useState } from "react";
import { MessageSquare, Send, CornerDownLeft, Sparkles, Eraser } from "lucide-react";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface AIConversationProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  loading: boolean;
  onClearChat: () => void;
}

export function AIConversation({
  messages,
  onSendMessage,
  loading,
  onClearChat
}: AIConversationProps) {
  const [input, setInput] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    onSendMessage(input.trim());
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="space-y-4 border border-border bg-card rounded-2xl p-4.5 shadow-xs">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4.5 w-4.5 text-primary" />
          <span className="text-xs font-bold text-foreground">Follow-up AI Chat</span>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={onClearChat}
            className="flex items-center gap-1.5 px-2 py-1 text-[10px] text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
          >
            <Eraser className="h-3 w-3" />
            <span>Reset Chat</span>
          </button>
        )}
      </div>

      {/* Chat Messages */}
      {messages.length > 0 && (
        <div className="space-y-3.5 max-h-[220px] overflow-y-auto pr-1">
          {messages.map((msg, index) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={index}
                className={`flex flex-col gap-1 max-w-[85%] ${
                  isUser ? "ml-auto items-end" : "mr-auto items-start"
                }`}
              >
                <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider">
                  {isUser ? "You" : "Assistant"}
                </span>
                <div
                  className={`p-3 rounded-2xl text-xs leading-relaxed ${
                    isUser
                      ? "bg-primary text-white rounded-tr-xs"
                      : "bg-muted text-foreground rounded-tl-xs border border-border"
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Form Input */}
      <form onSubmit={handleSubmit} className="flex gap-2 relative">
        <textarea
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Refine result (e.g. 'make it shorter' or 'translate to Spanish')..."
          className="flex-1 p-3 pr-10 border border-border bg-muted/20 focus:bg-card rounded-xl text-xs focus:outline-none focus:border-primary resize-none min-h-[42px] max-h-[80px]"
          disabled={loading}
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="absolute right-2 top-2.5 p-1.5 bg-primary text-white disabled:opacity-40 disabled:hover:bg-primary hover:bg-primary-hover rounded-lg transition-colors"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
      
      <div className="flex items-center gap-1 text-[9px] text-muted-foreground justify-center">
        <Sparkles className="h-2.5 w-2.5 text-primary" />
        <span>Type your instruction and press Enter. AI keeps the outputs contextual.</span>
      </div>
    </div>
  );
}
