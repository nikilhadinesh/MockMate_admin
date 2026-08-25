// app/api/collections/[name]/route.ts
// Oru specific collection oda documents ellam fetch pandrom
// (e.g. /api/collections/users, /api/collections/bookmarks).

import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getCollectionDocuments } from "@/lib/operations";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const { name } = await params;
  const limitParam = req.nextUrl.searchParams.get("limit");
  const limit = limitParam ? Math.min(Number(limitParam) || 100, 500) : 100;

  const documents = await getCollectionDocuments(name, limit);
  return NextResponse.json({ success: true, collection: name, documents });
}