"use client";

// app/dashboard/collections/DocField.tsx
// Oru Firestore field value-ah render pandrom. Simple string/number/boolean
// na inline-ah kaatrom, array/object na formatted JSON block-ah kaatrom
// (namba data la questions[], techstack[], categoryScores{} maari nested
// fields nirya irukku, so ithu ellathayum handle pannanum).

function isPlainValue(value: unknown) {
  return (
    value === null ||
    value === undefined ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  );
}

export default function DocField({ label, value }: { label: string; value: unknown }) {
  if (isPlainValue(value)) {
    return (
      <div className="flex gap-2 py-1 text-sm items-baseline">
        <span className="text-slate-500 shrink-0">{label}:</span>
        <span className="text-slate-200 break-all">
          {value === null || value === undefined || value === "" ? (
            <span className="text-slate-600 italic">empty</span>
          ) : (
            String(value)
          )}
        </span>
      </div>
    );
  }

  return (
    <div className="py-1 text-sm">
      <span className="text-slate-500">{label}:</span>
      <pre className="mt-1 bg-black/30 border border-[#1e293b] rounded-lg p-2.5 text-xs text-slate-300 overflow-x-auto whitespace-pre-wrap break-words">
        {JSON.stringify(value, null, 2)}
      </pre>
    </div>
  );
}