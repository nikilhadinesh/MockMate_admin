// app/api/interviews/create/route.ts
// Admin oru specific company/role ku puthu mock interview add panna
// ithu hit aagum. Questions Groq vechu generate panni, "interviews"
// collection-la save pandrom (main MockMate app use panra ATHE
// doc shape) — so udane main app-la teriyum (isVisible: true na).

import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { createCompanyInterview } from "@/lib/operations";

interface CreateInterviewBody {
  role: string;
  companyName?: string;
  type: string;
  level: string;
  techstack: string; // comma-separated from the form
  amount?: number;
  isVisible?: boolean;
  isPremium?: boolean;
  coverImage?: string;
  notifyUsers?: boolean;
}

export async function POST(req: NextRequest) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body: CreateInterviewBody = await req.json();
    const { role, companyName, type, level, techstack, amount, isVisible, isPremium, coverImage, notifyUsers } = body;

    if (!role?.trim() || !type?.trim() || !level?.trim()) {
      return NextResponse.json(
        { success: false, error: "Role, type and level are required" },
        { status: 400 }
      );
    }

    const techstackArr = (techstack || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const result = await createCompanyInterview({
      role,
      companyName,
      type,
      level,
      techstack: techstackArr,
      amount: amount || 8,
      isVisible: isVisible ?? true,
      isPremium: isPremium ?? false,
      coverImage,
      notifyUsers: notifyUsers ?? true,
    });

    if (!result.success) {
      return NextResponse.json(result, { status: 500 });
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error("create interview error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to create interview" },
      { status: 500 }
    );
  }
}