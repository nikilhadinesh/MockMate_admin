// app/dashboard/robot-interview/history/page.tsx
// Ellam robotSessions list pandrom, click pannina full transcript + feedback
// paakalam. Admin verdict override + resend option kooda irukku.

"use client";

import { useEffect, useState } from "react";
import {
  ChevronRight,
  CheckCircle2,
  XCircle,
  Clock,
  Mail,
  RotateCcw,
} from "lucide-react";

interface Answer {
  question: string;
  answer: string;
}

interface Feedback {
  overallScore: number;
  perQuestionScores: { question: string; score: number; comment: string }[];
  strengths: string[];
  improvements: string[];
}

interface Session {
  id: string;
  candidateName: string;
  candidateEmail: string;
  role: string;
  status: string;
  verdict?: "selected" | "rejected";
  questions: string[];
  answers: Answer[];
  feedback?: Feedback;
  emailStatus?: string;
  createdAt: string;
}

export default function RobotInterviewHistory() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selected, setSelected] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [overriding, setOverriding] = useState(false);

  useEffect(() => {
    fetchSessions();
  }, []);

  async function fetchSessions() {
    setLoading(true);
    try {
      const res = await fetch("/api/robot/sessions"); // list endpoint — reuses existing Firestore fetch pattern
      const data = await res.json();
      if (data.success) setSessions(data.sessions);
    } catch (err) {
      console.error("Failed to load sessions:", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleOverrideResend(session: Session, newVerdict: "selected" | "rejected") {
    setOverriding(true);
    try {
      const res = await fetch(`/api/robot/sessions/${session.id}/override`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verdict: newVerdict }),
      });
      const data = await res.json();
      if (data.success) {
        await fetchSessions();
        setSelected(null);
      }
    } catch (err) {
      console.error("Override failed:", err);
    } finally {
      setOverriding(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0b111e] text-gray-100 p-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-xl font-semibold mb-6">Robot Interview Sessions</h1>

        {loading ? (
          <p className="text-gray-500 text-sm">Loading sessions...</p>
        ) : sessions.length === 0 ? (
          <p className="text-gray-500 text-sm">No sessions yet.</p>
        ) : (
          <div className="grid gap-3">
            {sessions.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelected(s)}
                className="flex items-center justify-between bg-[#111827]/60 border border-white/5 hover:border-[#10b981]/30 rounded-xl p-4 text-left transition"
              >
                <div>
                  <p className="font-medium">{s.candidateName}</p>
                  <p className="text-sm text-gray-400">
                    {s.role} · {new Date(s.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={s.status} verdict={s.verdict} />
                  <ChevronRight className="w-4 h-4 text-gray-500" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {selected && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-[#111827] border border-white/10 rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold">{selected.candidateName}</h2>
                <p className="text-sm text-gray-400">
                  {selected.role} · {selected.candidateEmail}
                </p>
              </div>
              <StatusBadge status={selected.status} verdict={selected.verdict} />
            </div>

            {selected.feedback && (
              <div className="mb-5 bg-[#0b111e] rounded-lg p-4 border border-white/5">
                <p className="text-sm text-gray-400 mb-2">
                  Overall Score:{" "}
                  <span className="text-[#10b981] font-semibold">
                    {selected.feedback.overallScore}/10
                  </span>
                </p>
                <div className="grid grid-cols-2 gap-4 mt-3">
                  <div>
                    <p className="text-xs text-gray-500 uppercase mb-1">Strengths</p>
                    <ul className="text-sm space-y-1">
                      {selected.feedback.strengths.map((s, i) => (
                        <li key={i} className="text-gray-300">• {s}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 uppercase mb-1">Improvements</p>
                    <ul className="text-sm space-y-1">
                      {selected.feedback.improvements.map((s, i) => (
                        <li key={i} className="text-gray-300">• {s}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-3 mb-5">
              {selected.answers.map((a, i) => (
                <div key={i} className="bg-[#0b111e] rounded-lg p-3 border border-white/5">
                  <p className="text-sm text-gray-400 mb-1">Q{i + 1}: {a.question}</p>
                  <p className="text-sm text-gray-100">{a.answer}</p>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
              <span className="flex items-center gap-1">
                <Mail className="w-3.5 h-3.5" />
                Email: {selected.emailStatus || "not sent"}
              </span>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => handleOverrideResend(selected, "selected")}
                disabled={overriding}
                className="flex-1 flex items-center justify-center gap-1.5 text-sm bg-[#10b981]/10 text-[#10b981] border border-[#10b981]/30 rounded-lg py-2 hover:bg-[#10b981]/20 transition disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Override → Selected & Resend
              </button>
              <button
                onClick={() => handleOverrideResend(selected, "rejected")}
                disabled={overriding}
                className="flex-1 flex items-center justify-center gap-1.5 text-sm bg-red-500/10 text-red-400 border border-red-500/30 rounded-lg py-2 hover:bg-red-500/20 transition disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Override → Rejected & Resend
              </button>
            </div>

            <button
              onClick={() => setSelected(null)}
              className="w-full mt-3 text-sm text-gray-500 hover:text-gray-300"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status, verdict }: { status: string; verdict?: string }) {
  if (status !== "completed") {
    return (
      <span className="flex items-center gap-1 text-xs text-yellow-400 bg-yellow-400/10 px-2.5 py-1 rounded-full">
        <Clock className="w-3 h-3" />
        {status}
      </span>
    );
  }
  if (verdict === "selected") {
    return (
      <span className="flex items-center gap-1 text-xs text-[#10b981] bg-[#10b981]/10 px-2.5 py-1 rounded-full">
        <CheckCircle2 className="w-3 h-3" />
        Selected
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1 text-xs text-red-400 bg-red-400/10 px-2.5 py-1 rounded-full">
      <XCircle className="w-3 h-3" />
      Rejected
    </span>
  );
}
