// lib/groq-client.ts
// Existing project la irukra ai + @ai-sdk/groq packages reuse pandrom.
// Ithu single place la vekkurathunala start-session, submit-answer,
// analyze-session ellame same config use pannum.

import { groq } from "@ai-sdk/groq";
import { generateText } from "ai";

export const GROQ_MODEL = "openai/gpt-oss-120b";

export async function groqGenerateText(prompt: string, system?: string) {
  const { text } = await generateText({
    model: groq(GROQ_MODEL),
    system,
    prompt,
  });
  return text;
}

// Groq oda Whisper-compatible STT endpoint ku raw audio anupi
// transcription vaanga use pandrom (submit-answer route la).
// Groq SDK la neraya native STT wrapper illa nu assume panni,
// direct REST call panrom (whisper-large-v3-turbo).
export async function groqTranscribeAudio(audioBuffer: Buffer, filename = "answer.wav") {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY missing in env");

  const formData = new FormData();
  const blob = new Blob([new Uint8Array(audioBuffer)], { type: "audio/wav" });
  formData.append("file", blob, filename);
  formData.append("model", "whisper-large-v3-turbo");

  const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: formData,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Groq STT failed: ${errText}`);
  }

  const data = await res.json();
  return data.text as string;
}

// analyze-session la Groq JSON return pannumbodhu, sometimes ```json fences
// vandhurum — adha safe ah strip panni parse pannrathukku.
export function parseJsonFromModel<T>(raw: string): T {
  const cleaned = raw.replace(/```json|```/g, "").trim();
  return JSON.parse(cleaned) as T;
}