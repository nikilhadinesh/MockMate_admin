"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export default function LogoutButton() {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  return (
    <button
      onClick={handleLogout}
      className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1e293b] hover:bg-[#273549] text-sm text-slate-300 transition-colors"
    >
      <LogOut className="w-4 h-4" />
      Logout
    </button>
  );
}
