// app/dashboard/interviews/page.tsx
// "interviews" collection-la irukra COMPANY / role-based mock interviews
// mattum inga list aagum. Robot/govt interviews thaniya
// /dashboard/robot-interview & /dashboard/robot-interview/history-la irukku.

import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/auth";
import { getCompanyInterviews } from "@/lib/operations";
import { ArrowLeft, Briefcase, Plus, Eye, EyeOff } from "lucide-react";

export default async function CompanyInterviewsPage() {
  const authed = await isAdminAuthenticated();
  if (!authed) redirect("/");

  const interviews = await getCompanyInterviews(100);

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to dashboard
      </Link>

      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#10b981]/10 flex items-center justify-center">
            <Briefcase className="w-5 h-5 text-[#10b981]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Company Interviews</h1>
            <p className="text-slate-400 text-sm mt-0.5">
              {interviews.length} role-based interview{interviews.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>
        <Link
          href="/dashboard/interviews/new"
          className="flex items-center gap-2 bg-[#10b981] hover:bg-[#0ea371] text-[#0b111e] font-medium text-sm px-4 py-2.5 rounded-lg transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Interview
        </Link>
      </div>

      {interviews.length === 0 ? (
        <p className="text-slate-500 text-sm">No company interviews yet — add one above.</p>
      ) : (
        <div className="grid gap-3">
          {interviews.map((iv: any) => (
            <div
              key={iv.id}
              className="bg-[#0b111e] border border-[#1e293b] rounded-2xl p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-slate-200 truncate">
                    {iv.role || "Untitled"}
                    {iv.companyName ? (
                      <span className="text-slate-500 font-normal"> · {iv.companyName}</span>
                    ) : null}
                  </p>
                  <p className="text-slate-500 text-xs mt-1">
                    {iv.level || "N/A"} · {iv.type || "N/A"} ·{" "}
                    {Array.isArray(iv.techstack) ? iv.techstack.join(", ") : iv.techstack || "N/A"}
                  </p>
                  <p className="text-slate-600 text-xs mt-1">
                    {Array.isArray(iv.questions) ? iv.questions.length : 0} questions ·{" "}
                    {iv.createdAt ? new Date(iv.createdAt).toLocaleDateString() : ""}
                  </p>
                </div>
                <span
                  className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-full shrink-0 ${
                    iv.isVisible
                      ? "text-[#10b981] bg-[#10b981]/10"
                      : "text-slate-500 bg-slate-500/10"
                  }`}
                >
                  {iv.isVisible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  {iv.isVisible ? "Visible" : "Hidden"}
                </span>
              </div>
              {iv.isPremium ? (
                <span className="inline-flex items-center gap-1 text-xs text-amber-400 bg-amber-400/10 px-2.5 py-1 rounded-full mt-3">
                  Premium
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs text-slate-500 bg-slate-500/10 px-2.5 py-1 rounded-full mt-3">
                  Free
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}