"use client";

import React, { useState } from "react";
import { Megaphone, Sparkles, Rocket, Send, Loader2, CheckCircle2 } from "lucide-react";

type BroadcastType = "announcement" | "new_interview" | "offer" | "update";

const QUICK_TEMPLATES: {
  label: string;
  icon: React.ReactNode;
  title: string;
  message: string;
  type: BroadcastType;
}[] = [
  {
    label: "Diwali Offer",
    icon: <Sparkles className="w-4 h-4" />,
    title: "🪔 Diwali Special Offer!",
    message:
      "This Diwali, get flat 40% off on MockMate Pro! Unlock unlimited premium interviews, longer timers, and certificates. Offer valid for a limited time only.",
    type: "offer",
  },
  {
    label: "New Interview",
    icon: <Rocket className="w-4 h-4" />,
    title: "New Interview Added",
    message: "A new interview role is now available on MockMate. Check it out and start practicing!",
    type: "new_interview",
  },
  {
    label: "App Update",
    icon: <Megaphone className="w-4 h-4" />,
    title: "MockMate Update",
    message: "We've rolled out new features and improvements. Refresh the app to check them out!",
    type: "update",
  },
];

export default function BroadcastPanel() {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState<BroadcastType>("announcement");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ success: boolean; text: string } | null>(null);

  const applyTemplate = (tpl: (typeof QUICK_TEMPLATES)[number]) => {
    setTitle(tpl.title);
    setMessage(tpl.message);
    setType(tpl.type);
    setResult(null);
  };

  const handleSend = async () => {
    if (!title.trim() || !message.trim() || sending) return;
    setSending(true);
    setResult(null);

    try {
      const res = await fetch("/api/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, message, type }),
      });
      const data = await res.json();

      if (data.success) {
        setResult({ success: true, text: `Sent to ${data.notifiedCount} users.` });
        setTitle("");
        setMessage("");
        setType("announcement");
      } else {
        setResult({ success: false, text: data.error || "Failed to send." });
      }
    } catch {
      setResult({ success: false, text: "Something went wrong. Try again." });
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
        <Megaphone className="w-5 h-5 text-[#10b981]" />
        Broadcast Notification
      </h2>

      <div className="flex flex-wrap gap-2 mb-4">
        {QUICK_TEMPLATES.map((tpl) => (
          <button
            key={tpl.label}
            onClick={() => applyTemplate(tpl)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1e293b] hover:bg-[#273549] text-sm text-slate-200 transition-colors"
          >
            {tpl.icon}
            {tpl.label}
          </button>
        ))}
      </div>

      <div className="bg-[#0b111e] border border-[#1e293b] rounded-2xl p-5 space-y-4">
        <div>
          <label className="text-sm text-slate-400 mb-1 block">Title</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Diwali Special Offer!"
            className="w-full h-11 rounded-lg px-3 bg-[#111827] border border-[#334155] text-slate-200 placeholder:text-slate-500 outline-none focus:border-[#10b981]"
          />
        </div>

        <div>
          <label className="text-sm text-slate-400 mb-1 block">Message</label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write the notification message users will see..."
            rows={4}
            className="w-full rounded-lg px-3 py-2 bg-[#111827] border border-[#334155] text-slate-200 placeholder:text-slate-500 outline-none focus:border-[#10b981] resize-none"
          />
        </div>

        <div>
          <label className="text-sm text-slate-400 mb-1 block">Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as BroadcastType)}
            className="w-full h-11 rounded-lg px-3 bg-[#111827] border border-[#334155] text-slate-200 outline-none focus:border-[#10b981]"
          >
            <option value="announcement">Announcement</option>
            <option value="new_interview">New Interview</option>
            <option value="offer">Offer / Promo</option>
            <option value="update">App Update</option>
          </select>
        </div>

        <button
          onClick={handleSend}
          disabled={sending || !title.trim() || !message.trim()}
          className="w-full h-11 rounded-lg bg-[#10b981] hover:bg-[#0ea371] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-medium transition-colors"
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          {sending ? "Sending..." : "Send to All Users"}
        </button>

        {result && (
          <div
            className={`flex items-center gap-2 text-sm px-3 py-2 rounded-lg ${
              result.success ? "bg-[#10b981]/10 text-[#10b981]" : "bg-red-500/10 text-red-400"
            }`}
          >
            {result.success && <CheckCircle2 className="w-4 h-4" />}
            {result.text}
          </div>
        )}
      </div>
    </div>
  );
}
