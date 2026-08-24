// app/api/robot/sessions/[id]/override/route.ts
// Admin manual ah verdict flip pannitu resend pannanum na ithu use pandrom.

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebase-admin";
import { sendResultEmail, FeedbackSummary } from "@/lib/email";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { verdict } = await req.json();

    if (verdict !== "selected" && verdict !== "rejected") {
      return NextResponse.json(
        { success: false, error: "Invalid verdict" },
        { status: 400 }
      );
    }

    const sessionRef = db.collection("robotSessions").doc(id);
    const sessionSnap = await sessionRef.get();

    if (!sessionSnap.exists) {
      return NextResponse.json(
        { success: false, error: "Session not found" },
        { status: 404 }
      );
    }

    const session = sessionSnap.data()!;

    await sessionRef.update({ verdict, overriddenAt: new Date().toISOString() });

    const feedbackSummary: FeedbackSummary = {
      overallScore: session.feedback?.overallScore ?? 0,
      strengths: session.feedback?.strengths ?? [],
      improvements: session.feedback?.improvements ?? [],
    };

    try {
      await sendResultEmail({
        to: session.candidateEmail,
        candidateName: session.candidateName,
        role: session.role,
        verdict,
        feedback: feedbackSummary,
      });

      await sessionRef.update({
        emailSentAt: new Date().toISOString(),
        emailStatus: "sent",
      });
    } catch (emailErr) {
      console.error("Resend email failed:", emailErr);
      await sessionRef.update({ emailStatus: "failed" });
      return NextResponse.json(
        { success: false, error: "Verdict updated but email failed" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, verdict });
  } catch (err) {
    console.error("override error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to override verdict" },
      { status: 500 }
    );
  }
}
