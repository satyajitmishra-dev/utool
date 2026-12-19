import { NextRequest, NextResponse } from "next/server";
import { SupportServerService } from "@/modules/support/server/support-service";
import { adminAuth, adminDb } from "@/lib/firebase-admin";
import { getAuthUser } from "@/lib/auth-server";
import { isAdmin } from "@/app/actions/support";
import { sendTicketReplyEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { ticketId, message, attachments, isPrivateNote, email } = body;

    if (!ticketId || !message || typeof message !== "string" || !message.trim()) {
      return NextResponse.json({ error: "Ticket ID and message are required." }, { status: 400 });
    }

    // Authenticate via Bearer ID token OR session cookie
    let uid: string | null = null;
    let displayName: string | undefined;

    const authHeader = req.headers.get("authorization");
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
    if (token && token !== "null" && token !== "undefined") {
      try {
        const decoded = await adminAuth.verifyIdToken(token);
        uid = decoded.uid;
        displayName = decoded.name || decoded.email;
      } catch {
        // Fall through to session cookie verification
      }
    }

    if (!uid) {
      const sessionUser = await getAuthUser();
      if (sessionUser) {
        uid = sessionUser.uid;
        displayName = sessionUser.name || sessionUser.email;
      }
    }

    const userIsAdmin = uid ? await isAdmin(uid) : false;
    const role = userIsAdmin ? "Agent" : "User";

    const ticketRef = adminDb.collection("supportTickets").doc(ticketId);
    const ticketDoc = await ticketRef.get();
    if (!ticketDoc.exists) {
      return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    }
    const ticketData = ticketDoc.data()!;

    // Authorize: admins can reply to any ticket; authenticated owners to their own; guests only to guest tickets
    if (!userIsAdmin) {
      if (ticketData.userId && ticketData.userId !== uid) {
        return NextResponse.json({ error: "Unauthorized to reply to this ticket." }, { status: 403 });
      }
      if (isPrivateNote) {
        return NextResponse.json({ error: "Only administrators can add internal notes." }, { status: 403 });
      }
    }

    const ticketMessage = await SupportServerService.addMessage(
      ticketId,
      uid || "guest",
      role,
      message.trim(),
      attachments,
      Boolean(isPrivateNote) && userIsAdmin
    );

    if (!(Boolean(isPrivateNote) && userIsAdmin)) {
      if (userIsAdmin) {
        let newStatus = ticketData.status;
        if (ticketData.status === "Open" || ticketData.status === "Waiting for User") {
          newStatus = "Investigating";
        }
        await ticketRef.update({
          status: newStatus,
          updatedAt: Date.now(),
        });

        try {
          await sendTicketReplyEmail({
            toEmail: ticketData.email || email,
            toName: ticketData.name || "Client",
            ticketId,
            subject: ticketData.subject,
            replyMessage: message.trim(),
            senderName: displayName || "UTool Support Team",
            isAdminReply: true,
          });
        } catch (emailErr) {
          console.error("Failed to send reply email to user:", emailErr);
        }
      } else {
        let newStatus = ticketData.status;
        if (ticketData.status === "Resolved" || ticketData.status === "Closed") {
          newStatus = "Open";
        }
        await ticketRef.update({
          status: newStatus,
          updatedAt: Date.now(),
        });

        try {
          const adminEmail = process.env.ADMIN_NOTIFY_EMAIL || process.env.ADMIN_MAIL || "support@utool.in";
          await sendTicketReplyEmail({
            toEmail: adminEmail,
            toName: "UTool Admin",
            ticketId,
            subject: ticketData.subject,
            replyMessage: message.trim(),
            senderName: ticketData.name || ticketData.email || "User",
            isAdminReply: false,
          });
        } catch (emailErr) {
          console.error("Failed to send reply email to admin:", emailErr);
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: ticketMessage,
    });
  } catch (error: any) {
    console.error("Support message creation error:", error);
    return NextResponse.json(
      { error: "Internal server error while sending message" },
      { status: 500 }
    );
  }
}
