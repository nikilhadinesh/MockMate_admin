// app/api/robot/analyze-session/route.ts
// Session mudinjadhum ithu run aagum — full transcript ah Groq ku anupi
// score/verdict/feedback vaangi Firestore la save pandrom, appram email trigger.

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebase-admin";
import { groqGenerateText, parseJsonFromModel } from "@/lib/groq-client";
import { sendResultEmail, FeedbackSummary } from "@/lib/email";

const PASS_THRESHOLD = Number(process.env.INTERVIEW_PASS_THRESHOLD || 6);

interface AnalysisResult {
  overallScore: number;
  perQuestionScores: { question: string; score: number; comment: string }[];
  strengths: string[];
  improvements: string[];
}

const SYSTEM_PROMPT = `You are an expert government-job interview panelist. You will be given
a role, a list of interview questions, and the candidate's transcribed answers.
Respond with ONLY valid JSON, no markdown fences, no preamble, matching this shape:
{
  "overallScore": number (0-10),
  "perQuestionScores": [{ "question": string, "score": number (0-10), "comment": string }],
  "strengths": string[],
  "improvements": string[]
}`;

export async function POST(req: NextRequest) {
  try {
    const { sessionId } = await req.json();

    if (!sessionId) {
      return NextResponse.json(
        { success: false, error: "sessionId required" },
        { status: 400 }
      );
    }

    const sessionRef = db.collection("robotSessions").doc(sessionId);
    const sessionSnap = await sessionRef.get();

    if (!sessionSnap.exists) {
      return NextResponse.json(
        { success: false, error: "Session not found" },
        { status: 404 }
      );
    }

    const session = sessionSnap.data()!;
    const { role, questions, answers, candidateName, candidateEmail } = session;

    const transcript = answers
      .map(
        (a: { question: string; answer: string }, i: number) =>
          `Q${i + 1}: ${a.question}\nA${i + 1}: ${a.answer}`
      )
      .join("\n\n");

    const prompt = `Role: ${role}\n\nTranscript:\n${transcript}\n\nEvaluate this candidate.`;

    const raw = await groqGenerateText(prompt, SYSTEM_PROMPT);
    const analysis = parseJsonFromModel<AnalysisResult>(raw);

    const verdict: "selected" | "rejected" =
      analysis.overallScore >= PASS_THRESHOLD ? "selected" : "rejected";

    await sessionRef.update({
      feedback: analysis,
      verdict,
      status: "completed",
      questions, // unchanged, kept for reference
    });

    // Email anuppurom — feedback summary pass pandrom
    const feedbackSummary: FeedbackSummary = {
      overallScore: analysis.overallScore,
      strengths: analysis.strengths,
      improvements: analysis.improvements,
    };

    try {
      await sendResultEmail({
        to: candidateEmail,
        candidateName,
        role,
        verdict,
        feedback: feedbackSummary,
      });

      await sessionRef.update({
        emailSentAt: new Date().toISOString(),
        emailStatus: "sent",
      });
    } catch (emailErr) {
      console.error("Email send failed:", emailErr);
      await sessionRef.update({
        emailStatus: "failed",
      });
    }

    return NextResponse.json({ success: true, verdict, analysis });
  } catch (err) {
    console.error("analyze-session error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to analyze session" },
      { status: 500 }
    );
  }
}
