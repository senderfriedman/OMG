import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isViewable } from "@/lib/documents";

export const dynamic = "force-dynamic";

// Sends a document to a signed-in user of its setting (or any client, for OMG's shared documents).
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Please sign in.", { status: 401 });
  const { id } = await params;
  const doc = await db.document.findFirst({
    where: { id, OR: [{ settingId: user.settingId }, { settingId: null }] },
    select: { data: true, mimeType: true, fileName: true },
  });
  if (!doc) return new NextResponse("Not found.", { status: 404 });
  const download = new URL(req.url).searchParams.has("download") || !isViewable(doc.mimeType);
  const ascii = doc.fileName.replace(/[^\x20-\x7e]/g, "_");
  return new NextResponse(new Uint8Array(doc.data), {
    headers: {
      "Content-Type": doc.mimeType,
      "Content-Length": String(doc.data.length),
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(doc.fileName)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
