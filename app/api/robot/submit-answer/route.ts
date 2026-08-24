// app/api/robot/submit-answer/route.ts
// Pi robot answer record pannitu (audio or already-transcribed text) ithu ku
// POST pannum. Answer ah Firestore la append pannitu, next question irundha
// robot ku anupuvom, illana session close pannitu analyze trigger pannuvom.

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebase-admin";
import { speakThenListen, robotSpeak, robotSetLed } from "@/lib/robot";
import { groqTranscribeAudio } from "@/lib/groq-client";

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let sessionId: string;
    let transcribedText: string;

    if (contentType.includes("multipart/form-data")) {
      // Raw audio vandhurukku — Pi WAV file ah anupiruntha idhu run aagum
      const formData = await req.formData();
      sessionId = formData.get("sessionId") as string;
      const audioFile = formData.get("audio") as File | null;

      if (!audioFile) {
        return NextResponse.json(
          { success: false, error: "No audio file received" },
          { status: 400 }
        );
      }

      const buffer = Buffer.from(await audioFile.arrayBuffer());
      transcribedText = await groqTranscribeAudio(buffer, audioFile.name);
    } else {
      // Pi-side STT already done na, JSON body la text nera varum
      const body = await req.json();
      sessionId = body.sessionId;
      transcribedText = body.answerText;
    }

    if (!sessionId || !transcribedText) {
      return NextResponse.json(
        { success: false, error: "sessionId or answer text missing" },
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
    const { questions, currentQuestionIndex, answers } = session;

    // Processing state la irukkumbodhu LED red pannrom (thinking)
    await robotSetLed("red");

    const currentQuestion = questions[currentQuestionIndex];
    const updatedAnswers = [
      ...answers,
      { question: currentQuestion, answer: transcribedText },
    ];
    const nextIndex = currentQuestionIndex + 1;

    if (nextIndex < questions.length) {
      // Innum questions irukku — next question ku pogurom
      await sessionRef.update({
        answers: updatedAnswers,
        currentQuestionIndex: nextIndex,
      });

      await speakThenListen(questions[nextIndex]);

      return NextResponse.json({
        success: true,
        status: "in_progress",
        nextQuestion: questions[nextIndex],
      });
    }

    // Questions ellam mudinjaachu — session close pandrom
    await sessionRef.update({
      answers: updatedAnswers,
      currentQuestionIndex: nextIndex,
      status: "analyzing",
    });

    await robotSpeak("Thank you, that concludes your interview.");
    await robotSetLed("blue"); // back to idle

    // analyze-session ah internally trigger pandrom (fire and forget aagama await pannrom
    // so failure na kooda log aagum)
    const analyzeUrl = new URL("/api/robot/analyze-session", req.url);
    fetch(analyzeUrl.toString(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId }),
    }).catch((err) => console.error("Failed to trigger analyze-session:", err));

    return NextResponse.json({
      success: true,
      status: "completed",
      message: "Interview finished, analysis triggered",
    });
  } catch (err) {
    console.error("submit-answer error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to process answer" },
      { status: 500 }
    );
  }
}
