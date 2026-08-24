// app/dashboard/robot-interview/page.tsx
// Candidate intake form — name/email/role/department vaangi
// question generate pannitu robot session start pandrom.

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, Loader2, Sparkles } from "lucide-react";

export default function RobotInterviewPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    candidateName: "",
    candidateEmail: "",
    role: "",
    department: "",
  });
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function updateField(key: string, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!form.candidateName || !form.candidateEmail || !form.role) {
      setError("Candidate name, email, and role are required.");
      return;
    }

    setLoading(true);
    try {
      // Step 1: fresh questions vaangrom
      setStatus("Generating interview questions...");
      const qRes = await fetch("/api/generate-role-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: form.role,
          department: form.department,
          amount: 8,
        }),
      });
      const qData = await qRes.json();
      if (!qData.success) throw new Error("Question generation failed");

      // Step 2: robot session start pandrom
      setStatus("Starting robot session...");
      const sRes = await fetch("/api/robot/start-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          questions: qData.questions,
        }),
      });
      const sData = await sRes.json();
      if (!sData.success) throw new Error(sData.error || "Session start failed");

      setStatus(
        sData.robotConnected
          ? "Session started! Robot is greeting the candidate."
          : "Session started, but robot could not be reached — check Pi connection."
      );

      setTimeout(() => {
        router.push("/dashboard/robot-interview/history");
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0b111e] text-gray-100 p-8">
      <div className="max-w-xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <div className="p-2 rounded-lg bg-[#10b981]/10">
            <Bot className="w-6 h-6 text-[#10b981]" />
          </div>
          <div>
            <h1 className="text-xl font-semibold">Robot Interview Session</h1>
            <p className="text-sm text-gray-400">
              Start a new physical mock interview via MockMate Robot
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 bg-[#111827]/60 border border-white/5 rounded-xl p-6"
        >
          <Field
            label="Candidate Name"
            value={form.candidateName}
            onChange={(v) => updateField("candidateName", v)}
            placeholder="e.g. Dinesh Kumar"
          />
          <Field
            label="Candidate Email"
            type="email"
            value={form.candidateEmail}
            onChange={(v) => updateField("candidateEmail", v)}
            placeholder="candidate@example.com"
          />
          <Field
            label="Role"
            value={form.role}
            onChange={(v) => updateField("role", v)}
            placeholder="e.g. Sub-Inspector, IBPS PO, RTO Officer"
          />
          <Field
            label="Department (optional)"
            value={form.department}
            onChange={(v) => updateField("department", v)}
            placeholder="e.g. Tamil Nadu Police"
          />

          {error && (
            <div className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-3">
              {error}
            </div>
          )}

          {status && !error && (
            <div className="text-sm text-[#10b981] bg-[#10b981]/10 border border-[#10b981]/20 rounded-lg p-3">
              {status}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-[#10b981] hover:bg-[#0ea371] disabled:opacity-60 text-[#0b111e] font-medium py-2.5 rounded-lg transition"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            {loading ? "Starting..." : "Start Robot Interview"}
          </button>
        </form>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div>
      <label className="block text-sm text-gray-400 mb-1.5">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-[#0b111e] border border-white/10 rounded-lg px-3 py-2 text-sm text-gray-100 placeholder:text-gray-600 focus:outline-none focus:ring-1 focus:ring-[#10b981]"
      />
    </div>
  );
}
