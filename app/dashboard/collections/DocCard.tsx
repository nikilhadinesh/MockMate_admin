"use client";

// app/dashboard/collections/DocCard.tsx
// Oru document-ah kaatrom, "Edit" button click pannina fields ellam
// oru JSON textarea-la editable-ah maarum. Save pannina PATCH
// /api/collections/[name]/[docId] hit aagum (merge:true update,
// so edit pannatha fields safe-ah irukum).

import { useState } from "react";
import { Pencil, Save, X, Loader2 } from "lucide-react";
import DocField from "./DocField";

export default function DocCard({
  collectionName,
  doc,
}: {
  collectionName: string;
  doc: { id: string; [key: string]: unknown };
}) {
  const { id, ...initialFields } = doc;
  const [fields, setFields] = useState(initialFields);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(() => JSON.stringify(initialFields, null, 2));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function startEdit() {
    setDraft(JSON.stringify(fields, null, 2));
    setError(null);
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false);
    setError(null);
  }

  async function handleSave() {
    setError(null);

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(draft);
    } catch {
      setError("Invalid JSON — check brackets/quotes and try again.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(
        `/api/collections/${encodeURIComponent(collectionName)}/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: parsed }),
        }
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Update failed");

      setFields((prev) => ({ ...prev, ...parsed }));
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-[#0b111e] border border-[#1e293b] rounded-2xl p-4">
      <div className="flex items-start justify-between gap-3 mb-2">
        <p className="text-xs text-slate-500 font-mono break-all">{id}</p>
        {editing ? (
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-1 text-xs text-[#10b981] bg-[#10b981]/10 hover:bg-[#10b981]/20 border border-[#10b981]/30 rounded-lg px-2.5 py-1 transition disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
              Save
            </button>
            <button
              onClick={cancelEdit}
              disabled={saving}
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 border border-white/10 rounded-lg px-2.5 py-1 transition disabled:opacity-60"
            >
              <X className="w-3 h-3" />
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={startEdit}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-[#10b981] border border-white/10 hover:border-[#10b981]/30 rounded-lg px-2.5 py-1 transition shrink-0"
          >
            <Pencil className="w-3 h-3" />
            Edit
          </button>
        )}
      </div>

      {editing ? (
        <div>
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={Math.min(Math.max(draft.split("\n").length + 1, 8), 30)}
            spellCheck={false}
            className="w-full bg-black/30 border border-[#1e293b] focus:border-[#10b981]/40 rounded-lg p-2.5 text-xs text-slate-200 font-mono outline-none resize-y"
          />
          {error && <p className="text-xs text-red-400 mt-2">{error}</p>}
          <p className="text-xs text-slate-600 mt-2">
            Edit the JSON above — only the fields you touch get updated, the rest stay as-is.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#1e293b]/60">
          {Object.entries(fields).map(([key, value]) => (
            <DocField key={key} label={key} value={value} />
          ))}
        </div>
      )}
    </div>
  );
}