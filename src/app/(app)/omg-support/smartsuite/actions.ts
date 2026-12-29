"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireSupportTeam } from "@/lib/support";
import { syncChildren } from "@/lib/smartsuite-sync";
import { pushRatingsToSmartSuite } from "@/lib/feedback-send";
import { dayToDate, isValidDay } from "@/lib/time";

export type ActionState = { error?: string; ok?: string };
const PATH = "/omg-support/smartsuite";

export async function runSync(): Promise<ActionState> {
  await requireSupportTeam();
  try {
    const r = await syncChildren();
    const ratings = await pushRatingsToSmartSuite().catch((e) => (e instanceof Error ? e.message : "Couldn't send parent ratings."));
    revalidatePath(PATH);
    const done = `Done: ${r.created} added, ${r.updated} kept up to date, ${r.waiting.length} waiting${r.errors ? `, ${r.errors} failed (see the log)` : ""}.`;
    return ratings ? { error: `${done} Parent ratings weren't sent: ${ratings}` } : { ok: done };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "The check failed." };
  }
}

/** Adds one waiting child now, without waiting for 3 days before term. */
export async function releaseNow(recordId: string): Promise<ActionState> {
  await requireSupportTeam();
  try {
    const r = await syncChildren({ release: recordId });
    revalidatePath(PATH);
    if (r.created) return { ok: "Added to the childminder's Child profiles." };
    return { error: r.waiting.find((w) => w.recordId === recordId)?.reason ?? "Couldn't add this child: see the log." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't add this child." };
  }
}

export async function linkSetting(settingId: string, formData: FormData) {
  await requireSupportTeam();
  const ssId = String(formData.get("smartsuiteId") ?? "").trim() || null;
  if (ssId) await db.setting.updateMany({ where: { smartsuiteId: ssId, NOT: { id: settingId } }, data: { smartsuiteId: null } });
  await db.setting.update({ where: { id: settingId }, data: { smartsuiteId: ssId } });
  revalidatePath(PATH);
}

export async function saveTerm(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireSupportTeam();
  const name = String(formData.get("name") ?? "").trim();
  const start = String(formData.get("startDate") ?? "").trim();
  if (!name) return { error: "Enter the term's name exactly as in SmartSuite's Funding Period, e.g. Autumn 2027." };
  if (!isValidDay(start)) return { error: "Enter the first day of term." };
  await db.term.upsert({ where: { name }, create: { name, startDate: dayToDate(start) }, update: { startDate: dayToDate(start) } });
  revalidatePath(PATH);
  return { ok: `${name} saved.` };
}

export async function deleteTerm(id: string) {
  await requireSupportTeam();
  await db.term.deleteMany({ where: { id } });
  revalidatePath(PATH);
}
