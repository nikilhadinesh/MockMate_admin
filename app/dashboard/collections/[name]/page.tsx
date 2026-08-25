// app/dashboard/collections/[name]/page.tsx
// Oru specific collection (users, bookmarks, purchases, notifications,
// robotSessions, feedback, interviews...) select pannina, adhoda ella
// documents-um field-by-field kaatrom.

import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/auth";
import { getCollectionDocuments } from "@/lib/operations";
import { ArrowLeft, FileJson } from "lucide-react";
import DocCard from "../DocCard";

export default async function CollectionDetailPage({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const authed = await isAdminAuthenticated();
  if (!authed) redirect("/");

  const { name } = await params;
  const documents = await getCollectionDocuments(decodeURIComponent(name), 100);

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <Link
        href="/dashboard/collections"
        className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to collections
      </Link>

      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-lg bg-[#10b981]/10 flex items-center justify-center">
          <FileJson className="w-5 h-5 text-[#10b981]" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">{name}</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            {documents.length} document{documents.length === 1 ? "" : "s"} (showing up to 100, most recent first)
          </p>
        </div>
      </div>

      {documents.length === 0 ? (
        <p className="text-slate-500 text-sm">No documents in this collection yet.</p>
      ) : (
        <div className="grid gap-3">
          {documents.map((doc) => (
            <DocCard
              key={(doc as { id: string }).id}
              collectionName={decodeURIComponent(name)}
              doc={doc as { id: string; [key: string]: unknown }}
            />
          ))}
        </div>
      )}
    </div>
  );
}