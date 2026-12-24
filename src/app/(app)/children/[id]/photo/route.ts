import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { imageResponse } from "@/lib/image-response";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse(null, { status: 401 });
  const { id } = await params;
  const photo = await db.childPhoto.findFirst({ where: { childId: id, child: { settingId: user.settingId } }, select: { data: true, mimeType: true } });
  if (!photo) return new NextResponse(null, { status: 404 });
  return imageResponse(photo.data, photo.mimeType);
}
