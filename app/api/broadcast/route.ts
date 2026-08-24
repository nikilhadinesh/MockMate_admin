import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { broadcastNotification } from "@/lib/operations";

export async function POST(req: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { title, message, type } = await req.json();

    if (!title || !message) {
      return NextResponse.json(
        { success: false, error: "Title and message are required" },
        { status: 400 }
      );
    }

    const result = await broadcastNotification({ title, message, type });
    if (!result.success) {
      return NextResponse.json(result, { status: 500 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("🔥 Error in broadcast route:", error);
    return NextResponse.json(
      { success: false, error: "Failed to send broadcast" },
      { status: 500 }
    );
  }
}
