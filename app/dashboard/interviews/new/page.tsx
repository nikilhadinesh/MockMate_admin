// app/dashboard/interviews/new/page.tsx
// Admin oru specific company/role ku puthu mock interview add panna
// indha form use pandrom. Submit pannina:
// 1. Groq vechu questions generate aagum
// 2. "interviews" collection-la doc create aagum (main app-oda same shape)
// 3. isVisible: true + notify ON na, ella users kudayum "New Interview" notification poidum

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Briefcase, Loader2, Sparkles } from "lucide-react";
import { interviewCovers } from "@/lib/interview-covers";

const TYPE_OPTIONS = ["Technical", "Behavioral", "Mixed"];
const LEVEL_OPTIONS = ["Junior", "Mid", "Senior"];

export default function NewCompanyInterviewPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    role: "",
    companyName: "",
    type: "Mixed",
    level: "Mid",
    techstack: "",
    amount: 8,
    isVisible: true,
    isPremium: false,
    coverImage: "", // empty = pick random cover automatically
    notifyUsers: true,
  });
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function updateField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!form.role.trim()) {
      setError("Role is required.");
      return;
    }

    setLoading(true);
    setStatus("Generating interview questions...");
    try {
      const res = await fetch("/api/interviews/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Failed to create interview");

      setStatus("Interview created!");
      setTimeout(() => {
        router.push("/dashboard/interviews");
      }, 800);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-10">
      <Link
        href="/dashboard/interviews"
        className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to company interviews
      </Link>

      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-lg bg-[#10b981]/10 flex items-center justify-center">
          <Briefcase className="w-5 h-5 text-[#10b981]" />
        </div>
        <div>
          <h1 className="text-xl font-semibold">New Company Interview</h1>
          <p className="text-sm text-slate-400">
            Add a new role-based mock interview for a company
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 bg-[#0b111e] border border-[#1e293b] rounded-2xl p-6"
      >
        <Field
          label="Role"
          value={form.role}
          onChange={(v) => updateField("role", v)}
          placeholder="e.g. Frontend Developer, Backend Engineer"
        />
        <Field
          label="Company (optional)"
          value={form.companyName}
          onChange={(v) => updateField("companyName", v)}
          placeholder="e.g. Zoho, TCS, a fictional startup name"
        />

        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Interview Type"
            value={form.type}
            onChange={(v) => updateField("type", v)}
            options={TYPE_OPTIONS}
          />
          <Select
            label="Level"
            value={form.level}
            onChange={(v) => updateField("level", v)}
            options={LEVEL_OPTIONS}
          />
        </div>

        <Field
          label="Tech Stack (comma-separated)"
          value={form.techstack}
          onChange={(v) => updateField("techstack", v)}
          placeholder="e.g. React, Node.js, MongoDB"
        />

        <div>
          <label className="block text-sm text-slate-400 mb-1.5">Cover Image</label>
          <select
            value={form.coverImage}
            onChange={(e) => updateField("coverImage", e.target.value)}
            className="w-full bg-[#111827] border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-[#10b981]"
          >
            <option value="">Random (default)</option>
            {interviewCovers.map((cover) => (
              <option key={cover} value={`/covers${cover}`}>
                {cover.replace("/", "")}
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-600 mt-1.5">
            Leave on "Random" to auto-pick one, or choose a specific cover shown on the interview card in the main app.
          </p>
        </div>

        <div>
          <label className="block text-sm text-slate-400 mb-1.5">Number of Questions</label>
          <input
            type="number"
            min={3}
            max={15}
            value={form.amount}
            onChange={(e) => updateField("amount", Number(e.target.value))}
            className="w-full bg-[#111827] border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-[#10b981]"
          />
        </div>

        <div className="space-y-2.5 pt-1">
          <Checkbox
            label="Visible to users immediately"
            checked={form.isVisible}
            onChange={(v) => updateField("isVisible", v)}
          />
          <Checkbox
            label="Premium interview (locked behind unlock / subscription)"
            checked={form.isPremium}
            onChange={(v) => updateField("isPremium", v)}
          />
          <Checkbox
            label="Notify all users about this new interview"
            checked={form.notifyUsers}
            onChange={(v) => updateField("notifyUsers", v)}
          />
        </div>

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
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {loading ? "Creating..." : "Create Interview"}
        </button>
      </form>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-sm text-slate-400 mb-1.5">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-[#111827] border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-[#10b981]"
      />
    </div>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <div>
      <label className="block text-sm text-slate-400 mb-1.5">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-[#111827] border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-[#10b981]"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </div>
  );
}

function Checkbox({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 rounded border-white/20 bg-[#111827] accent-[#10b981]"
      />
      {label}
    </label>
  );
}