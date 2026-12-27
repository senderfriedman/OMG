import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { syncChildren } from "@/lib/smartsuite-sync";

export const dynamic = "force-dynamic";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/**
 * Optional: a SmartSuite automation can call this when a Children Record changes, so the
 * app checks straight away instead of waiting for the next 30-minute run. The request body is
 * ignored: the app always reads the records from SmartSuite itself.
 */
export async function POST(req: Request) {
  const secret = (process.env.SMARTSUITE_WEBHOOK_SECRET ?? "").trim();
  const given = new URL(req.url).searchParams.get("key") ?? req.headers.get("x-omg-key") ?? "";
  if (!secret || !same(given, secret)) return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  syncChildren().catch(() => {});
  return NextResponse.json({ ok: true });
}
