// app/api/generate-role-questions/route.ts
// Candidate intake form submit pannumbodhu ithu first hit aagum.
// Role + department vaangi, Groq ku anupi relevant interview questions
// generate pandrom. Ithu robot session start panna use aagum.

import { NextRequest, NextResponse } from "next/server";
import { groqGenerateText, parseJsonFromModel } from "@/lib/groq-client";

interface GenerateQuestionsBody {
  role: string;
  department?: string;
  amount?: number;
}

interface QuestionsResult {
  questions: string[];
}

const SYSTEM_PROMPT = `You are an expert government-job interview panelist. You will be given
a job role and optionally a department. Generate realistic, relevant mock interview
questions a candidate would face for that role. Mix in technical/role-specific questions,
situational/behavioral questions, and general awareness questions where appropriate.
Respond with ONLY valid JSON, no markdown fences, no preamble, matching this shape:
{
  "questions": string[]
}`;

export async function POST(req: NextRequest) {
  try {
    const body: GenerateQuestionsBody = await req.json();
    const { role, department, amount = 8 } = body;

    if (!role) {
      return NextResponse.json(
        { success: false, error: "role is required" },
        { status: 400 }
      );
    }

    const prompt = `Role: ${role}\nDepartment: ${
      department || "N/A"
    }\n\nGenerate exactly ${amount} interview questions for this role.`;

    const raw = await groqGenerateText(prompt, SYSTEM_PROMPT);
    const result = parseJsonFromModel<QuestionsResult>(raw);

    if (!result?.questions?.length) {
      throw new Error("No questions returned from model");
    }

    return NextResponse.json({
      success: true,
      questions: result.questions,
    });
  } catch (err) {
    console.error("generate-role-questions error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to generate questions" },
      { status: 500 }
    );
  }
}
