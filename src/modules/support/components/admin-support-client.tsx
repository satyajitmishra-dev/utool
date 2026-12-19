// src/modules/support/components/admin-support-client.tsx

"use client";

import React, { useState, useEffect } from "react";
import {
  MessageSquare,
  Star,
  Trash,
  CheckCircle,
  AlertTriangle,
  MessageCircle,
  X,
  ArrowLeft,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SupportTicket, TicketMessage } from "@/modules/support/types";
import { useAuth } from "@/context/auth-context";
import { formatDistanceToNow } from "date-fns";
import { db } from "@/config/firebase";
import { collection, query, orderBy, onSnapshot, where } from "firebase/firestore";
import { updateTicketStatusAction, deleteReviewAction, deleteTicketAction } from "@/app/actions/support";
import { toast } from "sonner";

export interface SystemReview {
  id: string;
  uid?: string | null;
  name: string;
  email: string;
  rating: number;
  message: string;
  toolSlug: string;
  screenshotUrl?: string | null;
  createdAt: string;
}

interface AdminSupportClientProps {
  initialTickets?: any[];
  initialReviews?: SystemReview[];
}

export function AdminSupportClient({
  initialTickets = [],
  initialReviews = [],
}: AdminSupportClientProps) {
  const { user } = useAuth();
  const [token, setToken] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"tickets" | "reviews">("tickets");
  const [tickets, setTickets] = useState<any[]>(initialTickets);
  const [reviews, setReviews] = useState<SystemReview[]>(initialReviews);
  const [loading, setLoading] = useState(false);

  const [activeTicket, setActiveTicket] = useState<any | null>(null);
  const [activeReview, setActiveReview] = useState<SystemReview | null>(null);
  const [messages, setMessages] = useState<TicketMessage[]>([]);
  const [replyText, setReplyText] = useState("");
  const [isPrivateNote, setIsPrivateNote] = useState(false);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      user.getIdToken().then((t) => setToken(t));
    } else {
      setToken(null);
    }
  }, [user]);

  // Real-time listener for messages in active ticket
  useEffect(() => {
    if (!activeTicket) return;

    try {
      const q = query(
        collection(db, "ticketMessages"),
        where("ticketId", "==", activeTicket.id)
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const docs = snapshot.docs.map(
          (doc) => ({ id: doc.id, ...doc.data() } as TicketMessage)
        );
        docs.sort((a, b) => a.createdAt - b.createdAt);
        setMessages(docs);
      });

      return () => unsubscribe();
    } catch (e) {
      console.warn("Failed to subscribe to ticket messages in real time:", e);
    }
  }, [activeTicket]);

  const handleReply = async () => {
    if (!activeTicket || !replyText.trim()) return;

    try {
      const res = await fetch("/api/support/message", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ticketId: activeTicket.id,
          message: replyText,
          isPrivateNote,
          email: user?.email,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setMessages([...messages, data.message]);
        setReplyText("");
        toast.success("Reply posted successfully");
      } else {
        toast.error(data.error || "Failed to post reply");
      }
    } catch (e) {
      console.error(e);
      toast.error("An error occurred while posting reply");
    }
  };

  const handleUpdateTicketStatus = async (nextStatus: "Open" | "Investigating" | "Waiting for User" | "Resolved" | "Closed") => {
    if (!activeTicket) return;
    try {
      const result = await updateTicketStatusAction(activeTicket.id, nextStatus);
      if (result.success) {
        toast.success(`Ticket marked as ${nextStatus}`);
        setActiveTicket((prev: any) => (prev ? { ...prev, status: nextStatus } : null));
        setTickets((prev) =>
          prev.map((t) => (t.id === activeTicket.id ? { ...t, status: nextStatus } : t))
        );
      } else {
        toast.error(result.error || "Failed to update ticket status");
      }
    } catch (e) {
      console.error(e);
      toast.error("An error occurred");
    }
  };

  const handleDeleteTicket = async () => {
    if (!activeTicket) return;
    if (!confirm("Permanently delete this support ticket and its messages?")) return;
    try {
      const result = await deleteTicketAction(activeTicket.id);
      if (result.success) {
        setTickets((prev) => prev.filter((t) => t.id !== activeTicket.id));
        setActiveTicket(null);
        toast.success("Ticket deleted");
      } else {
        toast.error(result.error || "Failed to delete ticket");
      }
    } catch {
      toast.error("Error deleting ticket");
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!confirm("Are you sure you want to permanently delete this review?")) return;
    setDeletingReviewId(reviewId);
    try {
      const res = await deleteReviewAction(reviewId);
      if (res.success) {
        setReviews((prev) => prev.filter((r) => r.id !== reviewId));
        if (activeReview?.id === reviewId) {
          setActiveReview(null);
        }
        toast.success("Review deleted successfully");
      } else {
        toast.error(res.error || "Failed to delete review");
      }
    } catch (e) {
      toast.error("Error deleting review");
    } finally {
      setDeletingReviewId(null);
    }
  };

  return (
    <div className="flex flex-col md:flex-row h-[calc(100vh-140px)] border border-border rounded-3xl overflow-hidden bg-card/40 backdrop-blur-xl shadow-sm">
      {/* Sidebar: Navigation & List */}
      <div
        className={`w-full md:w-84 border-b md:border-b-0 md:border-r border-border bg-card flex flex-col shrink-0 h-full ${
          (activeTicket || activeReview) ? "hidden md:flex" : "flex"
        }`}
      >
        <div className="flex border-b border-border">
          <button
            className={`flex-1 p-3 text-xs font-bold text-center border-b-2 transition-colors cursor-pointer ${
              activeTab === "tickets"
                ? "border-primary text-primary bg-primary/5"
                : "border-transparent text-muted-foreground hover:bg-muted/30"
            }`}
            onClick={() => {
              setActiveTab("tickets");
              setActiveReview(null);
            }}
          >
            Support Tickets ({tickets.length})
          </button>
          <button
            className={`flex-1 p-3 text-xs font-bold text-center border-b-2 transition-colors cursor-pointer ${
              activeTab === "reviews"
                ? "border-primary text-primary bg-primary/5"
                : "border-transparent text-muted-foreground hover:bg-muted/30"
            }`}
            onClick={() => {
              setActiveTab("reviews");
              setActiveTicket(null);
            }}
          >
            Tool Reviews ({reviews.length})
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {activeTab === "tickets" ? (
            tickets.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground text-xs">
                No tickets found.
              </div>
            ) : (
              tickets.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setActiveTicket(t)}
                  className={`p-4 border-b border-border cursor-pointer transition-colors ${
                    activeTicket?.id === t.id
                      ? "bg-primary/10 border-l-4 border-l-primary"
                      : "hover:bg-muted/30 border-l-4 border-l-transparent"
                  }`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <h4 className="font-semibold text-xs truncate pr-2">
                      {t.subject}
                    </h4>
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                      {t.createdAt ? formatDistanceToNow(new Date(t.createdAt)) + " ago" : ""}
                    </span>
                  </div>
                  <div className="flex justify-between items-center mt-2">
                    <span
                      className={`text-[9px] px-2 py-0.5 rounded-full font-semibold ${
                        t.status === "Open"
                          ? "bg-emerald-500/10 text-emerald-400"
                          : t.status === "Resolved"
                          ? "bg-blue-500/10 text-blue-400"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {t.status}
                    </span>
                    <span className="text-[11px] text-muted-foreground truncate max-w-[140px]">
                      {t.email}
                    </span>
                  </div>
                </div>
              ))
            )
          ) : reviews.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-xs">
              No reviews found.
            </div>
          ) : (
            reviews.map((r) => (
              <div
                key={r.id}
                onClick={() => setActiveReview(r)}
                className={`p-4 border-b border-border cursor-pointer transition-colors ${
                  activeReview?.id === r.id
                    ? "bg-primary/10 border-l-4 border-l-primary"
                    : "hover:bg-muted/30 border-l-4 border-l-transparent"
                }`}
              >
                <div className="flex justify-between items-start mb-1">
                  <h4 className="font-semibold text-xs font-mono text-purple-400 truncate">
                    {r.toolSlug}
                  </h4>
                  <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                    {formatDistanceToNow(new Date(r.createdAt))} ago
                  </span>
                </div>
                <div className="flex items-center gap-1 my-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-3 h-3 ${
                        star <= r.rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-muted-foreground/20"
                      }`}
                    />
                  ))}
                  <span className="text-[10px] text-muted-foreground ml-1">
                    by {r.name}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                  {r.message}
                </p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main Detail Area */}
      <div
        className={`flex-1 flex flex-col bg-background/50 h-full ${
          (activeTicket && activeTab === "tickets") ||
          (activeReview && activeTab === "reviews")
            ? "flex"
            : "hidden md:flex"
        }`}
      >
        {activeTab === "tickets" && activeTicket ? (
          <>
            <div className="p-4 border-b border-border bg-card/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setActiveTicket(null)}
                  className="md:hidden p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
                >
                  <ArrowLeft className="h-4.5 w-4.5" />
                </button>
                <div>
                  <h3 className="font-bold text-sm md:text-base leading-tight">
                    {activeTicket.subject}
                  </h3>
                  <p className="text-[10px] md:text-xs text-muted-foreground mt-0.5">
                    User: {activeTicket.email} • Tier: {activeTicket.tier}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={activeTicket.status || "Open"}
                  onChange={(e) => handleUpdateTicketStatus(e.target.value as any)}
                  className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="Open">Open</option>
                  <option value="Investigating">Investigating</option>
                  <option value="Waiting for User">Waiting for User</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Closed">Closed</option>
                </select>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-red-400 border-red-500/20 hover:bg-red-500/10"
                  onClick={handleDeleteTicket}
                  title="Delete ticket"
                >
                  <Trash className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.senderRole === "Agent" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`p-4 rounded-2xl max-w-[80%] ${
                      msg.isPrivateNote
                        ? "bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-500/30"
                        : msg.senderRole === "Agent"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted border border-border"
                    }`}
                  >
                    {msg.isPrivateNote && (
                      <div className="text-[10px] uppercase font-bold text-amber-600 mb-1 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Internal Note
                      </div>
                    )}
                    <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                  </div>
                  <span className="text-[10px] text-muted-foreground mt-1 mx-2">
                    {formatDistanceToNow(msg.createdAt)} ago
                  </span>
                </div>
              ))}
            </div>

            <div className="p-4 bg-card border-t border-border">
              <div className="flex gap-2 mb-2">
                <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPrivateNote}
                    onChange={(e) => setIsPrivateNote(e.target.checked)}
                    className="rounded"
                  />
                  Internal Note (Hidden from user)
                </label>
              </div>
              <textarea
                placeholder="Type your reply..."
                className="w-full bg-muted/50 border border-border rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-primary min-h-[80px] text-sm"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
              />
              <div className="flex justify-end mt-2">
                <Button onClick={handleReply} disabled={!replyText.trim()}>
                  Send Reply
                </Button>
              </div>
            </div>
          </>
        ) : activeTab === "reviews" && activeReview ? (
          <div className="flex-1 flex flex-col h-full overflow-y-auto">
            <div className="p-5 border-b border-border bg-card/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setActiveReview(null)}
                  className="md:hidden p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
                >
                  <ArrowLeft className="h-4.5 w-4.5" />
                </button>
                <div>
                  <h3 className="font-bold text-base leading-tight">
                    Review for: <span className="font-mono text-purple-400">{activeReview.toolSlug}</span>
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Submitted by {activeReview.name} ({activeReview.email})
                  </p>
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDeleteReview(activeReview.id)}
                loading={deletingReviewId === activeReview.id}
                className="text-red-400 border-red-500/20 hover:bg-red-500/10 gap-1.5"
              >
                <Trash className="h-3.5 w-3.5" />
                <span>Delete Review</span>
              </Button>
            </div>

            <div className="p-6 space-y-6 max-w-2xl">
              {/* Star Rating Badge */}
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`h-5 w-5 ${
                        s <= activeReview.rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-muted-foreground/20"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm font-bold text-foreground">
                  {activeReview.rating} out of 5 stars
                </span>
                <span className="text-xs text-muted-foreground ml-auto">
                  {new Date(activeReview.createdAt).toLocaleString()}
                </span>
              </div>

              {/* Review Message */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                  Review Text
                </label>
                <div className="p-4 rounded-2xl border border-border bg-card text-sm text-foreground whitespace-pre-wrap leading-relaxed shadow-inner">
                  {activeReview.message}
                </div>
              </div>

              {/* Screenshot attached */}
              {activeReview.screenshotUrl && (
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                    Attached Screenshot
                  </label>
                  <a
                    href={activeReview.screenshotUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded-2xl border border-border overflow-hidden group relative max-w-md"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeReview.screenshotUrl}
                      alt="Review attachment"
                      className="w-full h-auto object-cover group-hover:scale-102 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold gap-1.5">
                      <ExternalLink className="h-4 w-4" />
                      <span>Open Full Size</span>
                    </div>
                  </a>
                </div>
              )}
            </div>
          </div>
        ) : activeTab === "tickets" ? (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-8 text-center">
            <MessageCircle className="w-16 h-16 mb-4 opacity-10" />
            <h3 className="text-lg font-bold text-foreground">Admin Workspace</h3>
            <p className="max-w-xs mt-2 text-xs">
              Select a ticket from the sidebar to view message history and respond.
            </p>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-8 text-center">
            <Star className="w-16 h-16 mb-4 opacity-10" />
            <h3 className="text-lg font-bold text-foreground">Review Moderation</h3>
            <p className="max-w-xs mt-2 text-xs">
              Select a review from the sidebar to inspect details or delete spam.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
