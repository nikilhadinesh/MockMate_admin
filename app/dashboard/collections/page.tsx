// app/dashboard/collections/page.tsx
// Firestore database la irukra ELLA collections-um (bookmarks, feedback,
// interviews, notifications, purchases, robotSessions, users...) doc
// count-oda inga list aagum. Click pannina andha collection oda ella
// data-um paakalam (/dashboard/collections/[name]).

import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/auth";
import { listAllCollections } from "@/lib/operations";
import { Database, ChevronRight, ArrowLeft } from "lucide-react";

export default async function CollectionsPage() {
  const authed = await isAdminAuthenticated();
  if (!authed) redirect("/");

  const collections = await listAllCollections();
  const totalDocs = collections.reduce((sum, c) => sum + c.count, 0);

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to dashboard
      </Link>

      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-lg bg-[#10b981]/10 flex items-center justify-center">
          <Database className="w-5 h-5 text-[#10b981]" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Firestore Collections</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            {collections.length} collections · {totalDocs} documents total
          </p>
        </div>
      </div>

      {collections.length === 0 ? (
        <p className="text-slate-500 text-sm">No collections found.</p>
      ) : (
        <div className="grid gap-3">
          {collections.map((col) => (
            <Link
              key={col.name}
              href={`/dashboard/collections/${col.name}`}
              className="flex items-center justify-between bg-[#0b111e] border border-[#1e293b] hover:border-[#10b981]/40 rounded-2xl p-4 transition-colors"
            >
              <div>
                <p className="font-medium text-slate-200">{col.name}</p>
                <p className="text-slate-500 text-xs mt-0.5">
                  {col.count} {col.count === 1 ? "document" : "documents"}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-500" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}