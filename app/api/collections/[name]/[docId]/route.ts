// app/api/collections/[name]/[docId]/route.ts
// All Collections page-la irundhu oru document-ah edit panna ithu use pandrom.
// Body-la { data: {...} } anுppinaal, andha fields mattum merge:true-a update
// aagum (mothama overwrite aagathu, so type panna mudiyatha fields safe-ah irukum).

import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { updateDocumentFields } from "@/lib/operations";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ name: string; docId: string }> }
) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { name, docId } = await params;
    const body = await req.json();

    if (!body?.data || typeof body.data !== "object") {
      return NextResponse.json(
        { success: false, error: "Body must include a 'data' object" },
        { status: 400 }
      );
    }

    const result = await updateDocumentFields({
      collectionName: decodeURIComponent(name),
      docId: decodeURIComponent(docId),
      data: body.data,
    });

    if (!result.success) {
      return NextResponse.json(result, { status: 500 });
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error("collection doc update error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to update document" },
      { status: 500 }
    );
  }
}