import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { imageResponse } from "@/lib/image-response";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new NextResponse(null, { status: 401 });
  const logo = await db.settingLogo.findUnique({ where: { settingId: user.settingId }, select: { data: true, mimeType: true } });
  if (!logo) return new NextResponse(null, { status: 404 });
  return imageResponse(logo.data, logo.mimeType);
}
