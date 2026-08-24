// app/api/robot/sessions/route.ts
// History page ku ellam sessions fetch panni return pandrom (recent first)

import { NextResponse } from "next/server";
import { db } from "@/lib/firebase-admin";

export async function GET() {
  try {
    const snap = await db
      .collection("robotSessions")
      .orderBy("createdAt", "desc")
      .get();

    const sessions = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

    return NextResponse.json({ success: true, sessions });
  } catch (err) {
    console.error("sessions list error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to fetch sessions" },
      { status: 500 }
    );
  }
}
