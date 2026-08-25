// app/api/collections/route.ts
// Firestore la irukra ELLA top-level collections-um (bookmarks, feedback,
// interviews, notifications, purchases, robotSessions, users, etc.) doc
// count-oda list pandrom. Puthu collection add aana kooda code maathanam
// venaam — db.listCollections() dynamic-ah eduthukum.

import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { listAllCollections } from "@/lib/operations";

export async function GET() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const collections = await listAllCollections();
  return NextResponse.json({ success: true, collections });
}