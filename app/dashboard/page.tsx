import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/auth";
import { getDashboardStats, getRecentInterviews } from "@/lib/operations";
import BroadcastPanel from "./BroadcastPanel";
import LogoutButton from "./LogoutButton";
import { Users, FileText, MessageSquareText, Bot, Briefcase, Database } from "lucide-react";

export default async function DashboardPage() {
  const authed = await isAdminAuthenticated();
  if (!authed) redirect("/");

  const [stats, recentInterviews] = await Promise.all([
    getDashboardStats(),
    getRecentInterviews(10),
  ]);

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">MockMate Admin</h1>
          <p className="text-slate-400 text-sm mt-1">Connected to the live MockMate database</p>
        </div>
        <LogoutButton />
      </div>

      {/* Section nav — Company interviews, Robot/Govt interviews, all Firestore collections */}
      <div className="flex flex-wrap items-center gap-3 mb-10">
        <Link
          href="/dashboard/interviews"
          className="flex items-center gap-2 bg-[#0b111e] border border-[#1e293b] hover:border-[#10b981]/40 text-slate-200 font-medium text-sm px-4 py-2.5 rounded-lg transition-colors"
        >
          <Briefcase className="w-4 h-4 text-[#10b981]" />
          Company Interviews
        </Link>
        <Link
          href="/dashboard/robot-interview"
          className="flex items-center gap-2 bg-[#10b981] hover:bg-[#0ea371] text-[#0b111e] font-medium text-sm px-4 py-2.5 rounded-lg transition-colors"
        >
          <Bot className="w-4 h-4" />
          Robot / Govt Interview
        </Link>
        <Link
          href="/dashboard/collections"
          className="flex items-center gap-2 bg-[#0b111e] border border-[#1e293b] hover:border-[#10b981]/40 text-slate-200 font-medium text-sm px-4 py-2.5 rounded-lg transition-colors"
        >
          <Database className="w-4 h-4 text-[#10b981]" />
          All Collections
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10">
        <StatCard icon={<Users className="w-5 h-5 text-[#10b981]" />} label="Total Users" value={stats.totalUsers} />
        <StatCard icon={<FileText className="w-5 h-5 text-[#10b981]" />} label="Company Interviews" value={stats.totalInterviews} />
        <StatCard icon={<Bot className="w-5 h-5 text-[#10b981]" />} label="Robot / Govt Sessions" value={stats.totalRobotSessions} />
        <StatCard icon={<MessageSquareText className="w-5 h-5 text-[#10b981]" />} label="Total Feedback" value={stats.totalFeedback} />
      </div>

      {/* Broadcast panel */}
      <BroadcastPanel />

      {/* Recent interviews */}
      <div className="mt-10">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Recent Company Interviews</h2>
          <Link href="/dashboard/interviews" className="text-xs text-[#10b981] hover:underline">
            View all
          </Link>
        </div>
        <div className="bg-[#0b111e] border border-[#1e293b] rounded-2xl divide-y divide-[#1e293b]">
          {recentInterviews.length === 0 ? (
            <p className="text-slate-500 text-sm p-4">No interviews found.</p>
          ) : (
            recentInterviews.map((iv) => (
              <div key={iv.id} className="p-4 flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium text-slate-200">{iv.role || "Untitled"}</p>
                  <p className="text-slate-500 text-xs mt-0.5">
                    {iv.level || "N/A"} · {Array.isArray(iv.techstack) ? iv.techstack.join(", ") : iv.techstack || "N/A"}
                  </p>
                </div>
                <span className="text-slate-500 text-xs">
                  {iv.createdAt ? new Date(iv.createdAt).toLocaleDateString() : ""}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="bg-[#0b111e] border border-[#1e293b] rounded-2xl p-4 flex items-center gap-3">
      <div className="w-10 h-10 rounded-lg bg-[#10b981]/10 flex items-center justify-center">{icon}</div>
      <div>
        <p className="text-xl font-bold">{value}</p>
        <p className="text-xs text-slate-500">{label}</p>
      </div>
    </div>
  );
}