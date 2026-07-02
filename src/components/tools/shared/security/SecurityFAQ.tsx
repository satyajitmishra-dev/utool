// src/components/tools/shared/security/SecurityFAQ.tsx

import React, { useState } from "react";
import { HelpCircle, ChevronDown, ChevronUp } from "lucide-react";

interface SecurityFAQProps {
  faqs: Array<{ question: string; answer: string }>;
}

export function SecurityFAQ({ faqs }: SecurityFAQProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (!faqs || faqs.length === 0) return null;

  return (
    <div className="space-y-4 select-text">
      
      {/* FAQ Label Header */}
      <div className="flex items-center gap-1.5 text-foreground font-bold">
        <HelpCircle className="h-4.5 w-4.5 text-primary" />
        <span className="text-xs uppercase tracking-wider">Frequently Asked Questions</span>
      </div>

      {/* Accordion list */}
      <div className="space-y-2.5">
        {faqs.map((faq, idx) => {
          const isOpen = activeIndex === idx;
          return (
            <div
              key={idx}
              className="border border-border/80 rounded-2xl overflow-hidden bg-card/20 transition-all"
            >
              <button
                onClick={() => setActiveIndex(isOpen ? null : idx)}
                className="w-full p-4 flex justify-between items-center text-left text-xs font-bold text-foreground hover:bg-muted/15 transition-all"
              >
                <span>{faq.question}</span>
                {isOpen ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
              </button>
              
              {isOpen && (
                <div className="p-4 pt-0 text-xs text-muted-foreground border-t border-border/40 leading-relaxed font-sans bg-muted/5 animate-in fade-in duration-200">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>

    </div>
  );
}
