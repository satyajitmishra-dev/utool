"use client";

import React, { useState, useEffect, useRef, useTransition, useCallback } from "react";
import Link from "next/link";
import { Paperclip, Loader2, Check, ArrowRight } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { submitTicketAction } from "@/app/actions/support";
import { cn } from "@/utils/cn";

interface SupportFormProps {
  defaultToolSlug?: string;
  initialName?: string;
  initialEmail?: string;
  embedded?: boolean;
  onSuccess?: (ticketId: string) => void;
  className?: string;
}

type TopicOption = {
  label: string;
  issueType: "bug_report" | "billing" | "feature_request" | "tool_error" | "general";
  pattern: RegExp;
};

const TOPICS: TopicOption[] = [
  {
    label: "Account & login",
    issueType: "general",
    pattern: /login|log in|password|sign ?in|account|2fa|locked|email change/i,
  },
  {
    label: "Bug or error",
    issueType: "bug_report",
    pattern: /error|bug|crash|fail|broken|not working|doesn'?t work|can'?t|cannot|stuck|freez|wrong/i,
  },
  {
    label: "Billing",
    issueType: "billing",
    pattern: /bill|invoice|charge|refund|payment|plan|subscription|price/i,
  },
  {
    label: "Feature request",
    issueType: "feature_request",
    pattern: /wish|would be nice|please add|feature|suggest|could you add|idea/i,
  },
  {
    label: "Performance",
    issueType: "tool_error",
    pattern: /slow|lag|loading|takes forever|performance|timeout/i,
  },
  {
    label: "Question",
    issueType: "general",
    pattern: /./,
  },
];

const SEVERITIES: Array<{
  label: string;
  value: "low" | "medium" | "high" | "urgent";
  eta: string;
  color: string;
}> = [
  { label: "Low", value: "low", eta: "2 working days", color: "#2b7de0" },
  { label: "Medium", value: "medium", eta: "1 working day", color: "#b7791f" },
  { label: "High", value: "high", eta: "about 4 hours", color: "#d9622b" },
  { label: "Urgent", value: "urgent", eta: "within the hour", color: "#c53b3b" },
];

const MAX_FILES = 4;
const MAX_FILE_BYTES = 8 * 1024 * 1024;

interface AttachedFile {
  id: string;
  file: File;
  url: string;
}

function getFirstName(name?: string | null, email?: string | null): string {
  const clean = (name || "").trim();
  if (clean) {
    return clean.split(/\s+/)[0].slice(0, 32);
  }
  const emailPrefix = (email || "").split("@")[0]?.trim();
  if (emailPrefix) {
    return emailPrefix.replace(/[._-]+/g, " ").split(" ")[0].slice(0, 32);
  }
  return "";
}

function buildSubject(message: string, topic: string): string {
  const oneLine = message.replace(/\s+/g, " ").trim();
  if (oneLine.length <= 72) return oneLine;
  const sliced = oneLine.slice(0, 72);
  const lastSpace = sliced.lastIndexOf(" ");
  const clean = (lastSpace > 24 ? sliced.slice(0, lastSpace) : sliced).trim();
  return clean.length >= 4 ? clean : `${topic} support request`;
}

export function SupportForm({
  defaultToolSlug,
  initialName = "",
  initialEmail = "",
  embedded = false,
  onSuccess,
  className,
}: SupportFormProps) {
  const { user } = useAuth();
  const [isPending, startTransition] = useTransition();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dragCounterRef = useRef(0);

  const [message, setMessage] = useState("");
  const [guestName, setGuestName] = useState(initialName);
  const [guestEmail, setGuestEmail] = useState(initialEmail);
  const [topic, setTopic] = useState<string>("Question");
  const [severityIndex, setSeverityIndex] = useState<number>(1);
  const [manualTopic, setManualTopic] = useState(false);
  const [manualSeverity, setManualSeverity] = useState(false);
  const [autoDetectedLabel, setAutoDetectedLabel] = useState(false);
  const [attachments, setAttachments] = useState<AttachedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const [submitted, setSubmitted] = useState<{
    ticketId: string;
    topic: string;
    severityLabel: string;
    eta: string;
    uploadWarning: boolean;
  } | null>(null);

  const resolvedName = (user?.displayName || initialName || guestName).trim();
  const resolvedEmail = (user?.email || initialEmail || guestEmail).trim();
  const isSignedIn = Boolean(user?.email || initialEmail);
  const firstName = getFirstName(user?.displayName || initialName, user?.email || initialEmail);

  const trimmedLen = message.trim().length;
  const canRevealSmart = trimmedLen >= 10;
  const canSend = canRevealSmart && !isPending;

  // Keep ObjectURL cleanup safe on unmount
  const attachmentsRef = useRef<AttachedFile[]>([]);
  useEffect(() => {
    attachmentsRef.current = attachments;
  }, [attachments]);
  useEffect(() => {
    return () => {
      attachmentsRef.current.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, []);

  // Auto-detect topic & urgency while typing unless manually overridden
  const guessClassification = useCallback(
    (value: string) => {
      if (!manualTopic) {
        const matched = TOPICS.find((t) => t.pattern.test(value)) || TOPICS[TOPICS.length - 1];
        setTopic(matched.label);
        setAutoDetectedLabel(true);
      }
      if (!manualSeverity) {
        const nextSev = /urgent|asap|down|outage|production|everyone|all users|lost (data|work)/i.test(value)
          ? 3
          : /block|can'?t (work|use|log)|unable|deadline|critical|crash/i.test(value)
          ? 2
          : /question|wondering|how (do|can)|suggest|wish|idea|nice if/i.test(value)
          ? 0
          : 1;
        setSeverityIndex(nextSev);
      }
    },
    [manualSeverity, manualTopic]
  );

  const handleMessageChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setMessage(value);
    if (value.trim().length >= 10) {
      guessClassification(value.trim());
    }
    e.target.style.height = "auto";
    e.target.style.height = `${Math.max(132, e.target.scrollHeight)}px`;
  };

  const addFiles = useCallback((fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    const validImages: File[] = [];
    for (const file of incoming) {
      if (!file.type.startsWith("image/")) continue;
      if (file.size >= MAX_FILE_BYTES) {
        toast.error(`"${file.name}" exceeds the 8MB image limit.`);
        continue;
      }
      validImages.push(file);
    }
    if (validImages.length === 0) return;

    setAttachments((prev) => {
      const remainingSlots = MAX_FILES - prev.length;
      if (remainingSlots <= 0) {
        toast.error(`You can attach up to ${MAX_FILES} screenshots.`);
        return prev;
      }
      if (validImages.length > remainingSlots) {
        toast.message(`Only the first ${remainingSlots} screenshot(s) were added (max ${MAX_FILES}).`);
      }
      const added = validImages.slice(0, remainingSlots).map((file) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        url: URL.createObjectURL(file),
      }));
      return [...prev, ...added];
    });
  }, []);

  const removeAttachment = (id: string) => {
    setAttachments((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((item) => item.id !== id);
    });
  };

  // Global clipboard paste & window drag-and-drop listeners (when form is visible)
  useEffect(() => {
    if (submitted) return;

    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files || []);
      if (files.some((f) => f.type.startsWith("image/"))) {
        addFiles(files);
      }
    };

    document.addEventListener("paste", onPaste);
    if (embedded) {
      return () => {
        document.removeEventListener("paste", onPaste);
      };
    }

    const onDragEnter = (e: DragEvent) => {
      e.preventDefault();
      if (!e.dataTransfer?.types?.includes("Files")) return;
      dragCounterRef.current += 1;
      setIsDragging(true);
    };
    const onDragLeave = () => {
      dragCounterRef.current -= 1;
      if (dragCounterRef.current <= 0) {
        dragCounterRef.current = 0;
        setIsDragging(false);
      }
    };
    const onDragOver = (e: DragEvent) => {
      e.preventDefault();
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      dragCounterRef.current = 0;
      setIsDragging(false);
      if (e.dataTransfer?.files?.length) {
        addFiles(e.dataTransfer.files);
      }
    };

    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("drop", onDrop);

    return () => {
      document.removeEventListener("paste", onPaste);
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("drop", onDrop);
    };
  }, [addFiles, embedded, submitted]);

  const handleSend = () => {
    if (!canSend) return;

    const finalName = resolvedName.length >= 2 ? resolvedName : getFirstName("", resolvedEmail) || "UTool User";
    if (!isSignedIn) {
      if (finalName.length < 2) {
        toast.error("Please enter your name so we know who to reply to.");
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resolvedEmail)) {
        toast.error("Please enter a valid email address for our reply.");
        return;
      }
    }

    const topicObj = TOPICS.find((t) => t.label === topic) || TOPICS[TOPICS.length - 1];
    const severityObj = SEVERITIES[severityIndex] || SEVERITIES[1];

    const formData = new FormData();
    formData.append("name", finalName.slice(0, 50));
    formData.append("email", resolvedEmail);
    if (defaultToolSlug) formData.append("toolSlug", defaultToolSlug);
    formData.append("issueType", topicObj.issueType);
    formData.append("topicLabel", topicObj.label);
    formData.append("priority", severityObj.value);
    formData.append("subject", buildSubject(message, topicObj.label));
    formData.append("message", message.trim());
    attachments.forEach((item) => {
      formData.append("screenshots", item.file);
    });

    startTransition(async () => {
      try {
        const result = await submitTicketAction(null, formData);
        if (result.success && result.ticketId) {
          const uploadWarning =
            (result as any).attachmentsAttempted > 0 &&
            (result as any).attachmentsUploaded < (result as any).attachmentsAttempted;
          setSubmitted({
            ticketId: result.ticketId,
            topic: topicObj.label,
            severityLabel: severityObj.label,
            eta: severityObj.eta,
            uploadWarning,
          });
          toast.success("Support request sent!");
          onSuccess?.(result.ticketId);
        } else {
          toast.error(result.error || "Failed to send support request.");
        }
      } catch (err) {
        console.error("Support submission error:", err);
        toast.error("An unexpected error occurred. Please try again.");
      }
    });
  };

  const handleReset = () => {
    attachments.forEach((item) => URL.revokeObjectURL(item.url));
    setAttachments([]);
    setMessage("");
    setTopic("Question");
    setSeverityIndex(1);
    setManualTopic(false);
    setManualSeverity(false);
    setAutoDetectedLabel(false);
    setSubmitted(null);
    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.style.height = "132px";
        textareaRef.current.focus();
      }
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      handleSend();
    }
  };

  const activeSeverity = SEVERITIES[severityIndex] || SEVERITIES[1];

  return (
    <div className={cn("w-full max-w-[620px] mx-auto", className)}>
      {/* Fullscreen Drag & Drop Overlay */}
      {!embedded && (
        <div
          className={cn(
            "fixed inset-0 z-50 grid place-items-center bg-[#4b35d6]/90 text-white transition-opacity duration-150",
            isDragging ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
          )}
          style={{
            fontFamily: "var(--font-dm-serif), var(--font-bricolage), Georgia, serif",
            fontSize: "clamp(26px, 4vw, 34px)",
          }}
        >
          Drop screenshots anywhere
        </div>
      )}

      {submitted ? (
        <div className="text-center py-4">
          <div
            className="mx-auto mb-5 grid h-[76px] w-[76px] place-items-center rounded-full bg-[#1f8a5b] text-white shadow-sm animate-in zoom-in-50 duration-300"
            aria-hidden="true"
          >
            <Check className="h-9 w-9 stroke-[2.5]" />
          </div>
          <h1
            className="m-0 mb-2 text-[34px] sm:text-[44px] font-normal leading-[1.05] text-[#1d1b3a] dark:text-foreground"
            style={{ fontFamily: "var(--font-dm-serif), var(--font-bricolage), Georgia, serif" }}
          >
            Got it, thank you!
          </h1>
          <p className="m-0 mb-5 text-[15px] sm:text-[16px] leading-[1.5] text-[#6b6a85] dark:text-muted-foreground">
            Filed under {submitted.topic} · {submitted.severityLabel} priority. Expect a reply{" "}
            {submitted.eta === "within the hour" ? "within the hour" : `in ${submitted.eta}`}.
          </p>

          <div className="inline-block rounded-[12px] bg-white dark:bg-card px-5 py-2.5 text-[14px] sm:text-[15px] font-bold text-[#1d1b3a] dark:text-foreground shadow-[0_1px_2px_rgba(40,30,110,0.08)] border border-[#e2e0f0]/70 dark:border-border break-all">
            Ticket #{submitted.ticketId}
          </div>

          {submitted.uploadWarning && (
            <p className="mt-3 text-[12px] text-[#b7791f] dark:text-amber-400">
              Your ticket was saved, but one or more screenshots could not be uploaded to storage.
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            {isSignedIn && (
              <Link
                href="/dashboard/support"
                className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#4b35d6] hover:bg-[#3b27b8] px-4 py-2 text-[14px] font-bold text-white transition-colors"
              >
                Track ticket
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="bg-transparent border-0 text-[#4b35d6] dark:text-[#a58cff] hover:underline font-bold text-[15px] cursor-pointer px-2 py-2"
            >
              Send another
            </button>
          </div>
        </div>
      ) : (
        <div>
          <p className="m-0 mb-1 text-[16px] font-medium text-[#6b6a85] dark:text-muted-foreground">
            {firstName ? `Hi ${firstName} 👋` : "Hi there 👋"}
          </p>
          <h1
            className={cn(
              "m-0 mb-5 font-normal leading-[1.05] text-[#1d1b3a] dark:text-foreground",
              embedded ? "text-[30px] sm:text-[36px]" : "text-[34px] sm:text-[44px]"
            )}
            style={{ fontFamily: "var(--font-dm-serif), var(--font-bricolage), Georgia, serif" }}
          >
            What&apos;s going wrong?
          </h1>

          {/* Main rounded input card */}
          <div className="rounded-[22px] bg-white dark:bg-card p-2 shadow-[0_1px_2px_rgba(40,30,110,0.06),0_16px_40px_rgba(40,30,110,0.09)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.25),0_16px_40px_rgba(0,0,0,0.25)] transition-shadow duration-200 focus-within:shadow-[0_0_0_3px_#4b35d6,0_16px_40px_rgba(40,30,110,0.12)] dark:border dark:border-border">
            <textarea
              ref={textareaRef}
              value={message}
              onChange={handleMessageChange}
              onKeyDown={handleKeyDown}
              placeholder="Describe it in a sentence or two. We'll sort out the rest."
              aria-label="Describe what's going wrong"
              autoFocus={!embedded}
              disabled={isPending}
              className="w-full min-h-[132px] border-0 outline-none resize-none bg-transparent px-4 pt-4 pb-1 text-[17px] sm:text-[18px] leading-[1.5] text-[#1d1b3a] dark:text-foreground placeholder:text-[#6b6a85]/75 dark:placeholder:text-muted-foreground/75"
            />

            <div className="flex flex-wrap items-center gap-2 p-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isPending}
                className="inline-flex items-center gap-1.5 rounded-[10px] border-0 bg-[#f3f1fb] dark:bg-muted px-3 py-2.5 text-[14px] font-medium text-[#1d1b3a] dark:text-foreground hover:bg-[#eeebff] dark:hover:bg-muted/80 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Paperclip className="h-[18px] w-[18px] text-[#4b35d6] dark:text-[#a58cff]" />
                <span>
                  {attachments.length > 0 ? `${attachments.length} added` : "Add screenshot"}
                </span>
              </button>

              <div className="flex items-center gap-1.5">
                {attachments.map((item) => (
                  <div
                    key={item.id}
                    className="group relative h-[38px] w-[38px] rounded-[8px] overflow-hidden border border-[#e2e0f0] dark:border-border shrink-0"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.url}
                      alt={item.file.name}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeAttachment(item.id)}
                      aria-label={`Remove ${item.file.name}`}
                      className="absolute inset-0 grid place-items-center border-0 bg-[#1d1b3a]/65 text-white text-[18px] leading-none opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleSend}
                disabled={!canSend}
                className="ml-auto inline-flex items-center gap-2 rounded-[12px] border-0 bg-[#4b35d6] px-6 py-3 text-[15px] font-bold text-white transition-all hover:bg-[#3b27b8] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{isPending ? "Sending…" : "Send"}</span>
              </button>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = "";
            }}
          />

          {/* Smart auto-detected classification drawer */}
          <div
            className={cn(
              "overflow-hidden transition-all duration-300 ease-out",
              canRevealSmart
                ? "mt-4 max-h-[420px] opacity-100"
                : "mt-0 max-h-0 opacity-0 pointer-events-none"
            )}
          >
            {/* Topic row */}
            <div className="mb-2.5 flex flex-wrap items-center gap-2.5">
              <span className="w-full sm:w-[70px] text-[13px] text-[#6b6a85] dark:text-muted-foreground shrink-0">
                Topic
              </span>
              <div className="flex flex-wrap gap-1.5 flex-1">
                {TOPICS.map((item) => {
                  const active = topic === item.label;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        setTopic(item.label);
                        setManualTopic(true);
                        setAutoDetectedLabel(false);
                      }}
                      className={cn(
                        "rounded-full border-[1.5px] px-3.5 py-1.5 text-[14px] font-medium transition-colors cursor-pointer",
                        active
                          ? "border-[#4b35d6] bg-[#4b35d6] text-white"
                          : "border-[#e2e0f0] dark:border-border bg-white dark:bg-card text-[#1d1b3a] dark:text-foreground hover:border-[#4b35d6]"
                      )}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
              {autoDetectedLabel && (
                <span className="w-full sm:pl-[80px] text-[12px] font-bold text-[#4b35d6] dark:text-[#a58cff]">
                  auto-detected
                </span>
              )}
            </div>

            {/* Urgency row */}
            <div className="mb-2.5 flex flex-wrap items-center gap-2.5">
              <span className="w-full sm:w-[70px] text-[13px] text-[#6b6a85] dark:text-muted-foreground shrink-0">
                Urgency
              </span>
              <div className="flex flex-wrap gap-1.5 flex-1">
                {SEVERITIES.map((sev, idx) => {
                  const active = severityIndex === idx;
                  return (
                    <button
                      key={sev.label}
                      type="button"
                      onClick={() => {
                        setSeverityIndex(idx);
                        setManualSeverity(true);
                      }}
                      style={
                        active
                          ? { backgroundColor: sev.color, borderColor: sev.color }
                          : undefined
                      }
                      className={cn(
                        "rounded-full border-[1.5px] px-3.5 py-1.5 text-[14px] font-medium transition-colors cursor-pointer",
                        active
                          ? "text-white"
                          : "border-[#e2e0f0] dark:border-border bg-white dark:bg-card text-[#1d1b3a] dark:text-foreground hover:border-[#4b35d6]"
                      )}
                    >
                      {sev.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Guest contact details (only asked when signed out) */}
            {!isSignedIn && (
              <div className="mt-3 mb-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Your name"
                  aria-label="Your name"
                  className="w-full rounded-[12px] border-[1.5px] border-[#e2e0f0] dark:border-border bg-white dark:bg-card px-3.5 py-2 text-[14px] text-[#1d1b3a] dark:text-foreground placeholder:text-[#6b6a85]/70 outline-none focus:border-[#4b35d6]"
                />
                <input
                  type="email"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="Email for our reply"
                  aria-label="Email for our reply"
                  className="w-full rounded-[12px] border-[1.5px] border-[#e2e0f0] dark:border-border bg-white dark:bg-card px-3.5 py-2 text-[14px] text-[#1d1b3a] dark:text-foreground placeholder:text-[#6b6a85]/70 outline-none focus:border-[#4b35d6]"
                />
              </div>
            )}

            <p className="m-0 mt-1 text-[13px] text-[#6b6a85] dark:text-muted-foreground">
              We aim to reply{" "}
              <b className="text-[#1d1b3a] dark:text-foreground">
                {activeSeverity.eta === "within the hour"
                  ? "within the hour"
                  : `in ${activeSeverity.eta}`}
              </b>
              .
              {defaultToolSlug ? (
                <span className="ml-2 text-[12px] opacity-80">
                  · Tool: <span className="font-medium">{defaultToolSlug}</span>
                </span>
              ) : null}
            </p>
          </div>

          <p className="m-0 mt-3.5 px-1 text-center text-[13px] text-[#6b6a85] dark:text-muted-foreground">
            Tip: paste or drag a screenshot straight in · Press ⌘/Ctrl + Enter to send
          </p>
        </div>
      )}
    </div>
  );
}
