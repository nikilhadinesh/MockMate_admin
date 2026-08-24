// app/api/robot/start-session/route.ts
// Candidate intake form submit pannumbodhu ithu hit aagum.
// 1. robotSessions doc create pandrom Firestore la
// 2. Robot ku greeting + first-question speak pannac colluvom
// 3. LED green (listening) ku maathrom

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebase-admin";
import { speakThenListen } from "@/lib/robot";

interface StartSessionBody {
  candidateName: string;
  candidateEmail: string;
  role: string;
  department?: string;
  questions: string[]; // already generated via /api/generate-role-questions
}

export async function POST(req: NextRequest) {
  try {
    const body: StartSessionBody = await req.json();
    const { candidateName, candidateEmail, role, department, questions } = body;

    // Basic validation — required fields illama session start pannaadha
    if (!candidateName || !candidateEmail || !role || !questions?.length) {
      return NextResponse.json(
        { success: false, error: "Missing required fields" },
        { status: 400 }
      );
    }

    const sessionRef = db.collection("robotSessions").doc();
    const sessionData = {
      candidateName,
      candidateEmail,
      role,
      department: department || null,
      questions,
      currentQuestionIndex: 0,
      answers: [] as { question: string; answer: string }[],
      status: "in_progress" as const,
      createdAt: new Date().toISOString(),
    };

    await sessionRef.set(sessionData);

    // First question ah robot ku speak panna solli, LED green pannrom
    const greeting = `Hi ${candidateName}, welcome to your ${role} mock interview. Let's begin — please introduce yourself.`;
    const robotOk = await speakThenListen(greeting);

    if (!robotOk) {
      // Robot offline na kooda session valid ah irukkanum — admin panel la
      // manually track panna mudiyum. So error illa, warning mattum.
      console.warn(`Robot unreachable for session ${sessionRef.id}`);
    }

    return NextResponse.json({
      success: true,
      sessionId: sessionRef.id,
      robotConnected: robotOk,
    });
  } catch (err) {
    console.error("start-session error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to start session" },
      { status: 500 }
    );
  }
}
