import React from "react";
import { getAuthUser } from "@/lib/auth-server";
import { isAdmin } from "@/app/actions/support";
import { adminDb } from "@/lib/firebase-admin";
import { AdminSupportClient } from "@/modules/support/components/admin-support-client";
import { redirect } from "next/navigation";
import { ShieldAlert, AlertTriangle } from "lucide-react";
import { isQuotaExceededError, toISOStringSafe } from "@/lib/admin/helpers";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Support Administration | Utool Workspace",
  description: "Manage technical support requests, bug reports, and features.",
};

export default async function AdminSupportPage() {
  const user = await getAuthUser();
  if (!user || !(await isAdmin(user.uid))) {
    redirect("/");
  }

  let tickets: any[] = [];
  let reviews: any[] = [];
  const notices: string[] = [];

  try {
    const snapshot = await adminDb
      .collection("supportTickets")
      .orderBy("updatedAt", "desc")
      .get();

    tickets = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        uid: data.userId || null,
        name: data.name || null,
        email: data.email || null,
        tier: data.tier || "Free",
        toolSlug: data.toolSlug || null,
        issueType: data.category || "General",
        subject: data.subject || "",
        message: data.message || "",
        screenshotUrl: data.screenshotUrl || null,
        priority: data.priority || "Medium",
        status: data.status || "Open",
        createdAt: toISOStringSafe(data.createdAt) || new Date(0).toISOString(),
        replies: [],
        timeline: (data.timeline || []).map((evt: any) => ({
          ...evt,
          createdAt: toISOStringSafe(evt.createdAt) || new Date(0).toISOString(),
        })),
      };
    });
  } catch (error: any) {
    console.error("Error fetching support tickets for admin:", error);
    notices.push(
      isQuotaExceededError(error)
        ? "Firestore daily quota exceeded while loading support tickets."
        : `Failed to load support tickets: ${error?.message || "Unknown error"}`
    );
  }

  try {
    const snapshot = await adminDb
      .collection("reviews")
      .orderBy("createdAt", "desc")
      .get();

    reviews = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        uid: data.uid || null,
        name: data.name || "Anonymous",
        email: data.email || "",
        rating: Number(data.rating) || 0,
        message: data.message || "",
        toolSlug: data.toolSlug || "general",
        screenshotUrl: data.screenshotUrl || null,
        createdAt: toISOStringSafe(data.createdAt) || new Date(0).toISOString(),
      };
    });
  } catch (error: any) {
    console.error("Error fetching reviews for admin:", error);
    notices.push(
      isQuotaExceededError(error)
        ? "Firestore daily quota exceeded while loading tool reviews."
        : `Failed to load tool reviews: ${error?.message || "Unknown error"}`
    );
  }

  return (
    <div className="py-8 px-6 max-w-7xl mx-auto space-y-6">
      <div className="border-b border-border/80 pb-5 flex items-center gap-2.5">
        <ShieldAlert className="h-5 w-5 text-purple-400" />
        <h1 className="text-xl font-extrabold tracking-tight text-foreground">
          Support &amp; Reviews Administration
        </h1>
      </div>

      {notices.length > 0 && (
        <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-300 flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
          <span>{notices.join(" ")}</span>
        </div>
      )}

      <AdminSupportClient initialTickets={tickets} initialReviews={reviews} />
    </div>
  );
}
