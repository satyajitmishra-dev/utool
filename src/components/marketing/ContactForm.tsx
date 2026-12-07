"use client";

import React, { useActionState } from "react";
import { submitTicketAction } from "@/app/actions/support";
import { Button } from "@/components/ui/button";
import { CheckCircle2, AlertCircle, Send } from "lucide-react";

const initialState = { success: false, message: "", ticketId: "" };

export function ContactForm() {
  const [state, formAction, isPending] = useActionState(
    submitTicketAction as any,
    initialState
  );

  if (state?.success) {
    return (
      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 space-y-3">
        <div className="flex items-center gap-2 text-emerald-500 font-bold text-sm">
          <CheckCircle2 className="h-5 w-5" />
          Message Received
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {state.message || "Thank you for contacting UTool. Our team will review your request and reply via email."}
        </p>
        {state.ticketId && (
          <p className="text-[11px] font-mono text-foreground">
            Reference ID: {state.ticketId}
          </p>
        )}
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="priority" value="medium" />

      {state?.message && !state.success && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 flex items-center gap-2 text-xs text-red-400">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{state.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="contact-name" className="text-xs font-bold text-foreground">
            Your Name
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            required
            minLength={2}
            placeholder="Jane Doe"
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-primary"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="contact-email" className="text-xs font-bold text-foreground">
            Email Address
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            required
            placeholder="you@example.com"
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-primary"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="contact-topic" className="text-xs font-bold text-foreground">
            Topic
          </label>
          <select
            id="contact-topic"
            name="issueType"
            defaultValue="general"
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-primary"
          >
            <option value="general">General Inquiry</option>
            <option value="bug_report">Bug Report / Tool Issue</option>
            <option value="billing">Billing &amp; Subscription</option>
            <option value="feature_request">Feature Request</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="contact-subject" className="text-xs font-bold text-foreground">
            Subject
          </label>
          <input
            id="contact-subject"
            name="subject"
            type="text"
            required
            minLength={4}
            placeholder="How can we help?"
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-primary"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="contact-message" className="text-xs font-bold text-foreground">
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          minLength={10}
          rows={5}
          placeholder="Please describe your question, issue, or feedback in detail..."
          className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-primary resize-y"
        />
      </div>

      <Button type="submit" disabled={isPending} className="inline-flex items-center gap-2">
        <Send className="h-3.5 w-3.5" />
        {isPending ? "Sending..." : "Send Message"}
      </Button>
    </form>
  );
}
