"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dayToDate, isValidDay, localDay } from "@/lib/time";
import { parseAreas } from "@/lib/eyfs";

export type FormState = { error?: string; ok?: boolean };

async function ownChild(childId: string) {
  const user = await requireUser();
  const child = await db.child.findFirst({ where: { id: childId, settingId: user.settingId } });
  return { user, child };
}

export async function addObservation(childId: string, _: FormState, formData: FormData): Promise<FormState> {
  const { user, child } = await ownChild(childId);
  if (!child) return { error: "Child not found." };
  const observedOn = String(formData.get("observedOn") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  if (!isValidDay(observedOn) || observedOn > localDay()) return { error: "Enter the date of the observation (not in the future)." };
  if (!note) return { error: "Describe what you observed." };
  const areas = parseAreas(formData);
  if (areas.length === 0) return { error: "Choose at least one area of learning." };
  await db.observation.create({
    data: { settingId: user.settingId, childId, observedOn: dayToDate(observedOn), areas, note, nextSteps: String(formData.get("nextSteps") ?? "").trim(), recordedById: user.id },
  });
  revalidatePath(`/development/${childId}`);
  revalidatePath("/development");
  return { ok: true };
}

export async function deleteObservation(id: string) {
  const user = await requireUser();
  const obs = await db.observation.findFirst({ where: { id, settingId: user.settingId } });
  if (!obs || (user.role !== "OWNER" && obs.recordedById !== user.id)) return;
  await db.observation.delete({ where: { id } });
  revalidatePath(`/development/${obs.childId}`);
  revalidatePath("/development");
}

const checkSchema = z.object({
  completedOn: z.string().refine((v) => isValidDay(v) && v <= localDay(), "Enter the date the check was completed."),
  psed: z.string().trim().min(1, "Write a summary for personal, social and emotional development."),
  cl: z.string().trim().min(1, "Write a summary for communication and language."),
  pd: z.string().trim().min(1, "Write a summary for physical development."),
  strengths: z.string().trim().default(""),
  support: z.string().trim().default(""),
});

export async function createProgressCheck(childId: string, _: FormState, formData: FormData): Promise<FormState> {
  const { user, child } = await ownChild(childId);
  if (!child) return { error: "Child not found." };
  const parsed = checkSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const check = await db.progressCheck.create({
    data: { settingId: user.settingId, childId, completedOn: dayToDate(d.completedOn), psed: d.psed, cl: d.cl, pd: d.pd, strengths: d.strengths, support: d.support, recordedById: user.id },
  });
  revalidatePath(`/development/${childId}`);
  revalidatePath("/development");
  redirect(`/development/check/${check.id}`);
}

export async function markCheckShared(id: string, formData: FormData) {
  const user = await requireUser();
  const day = String(formData.get("date") ?? "");
  const check = await db.progressCheck.findFirst({ where: { id, settingId: user.settingId } });
  if (!check || !isValidDay(day) || day > localDay()) return;
  await db.progressCheck.update({ where: { id }, data: { parentSharedOn: dayToDate(day) } });
  revalidatePath(`/development/check/${id}`);
  revalidatePath(`/development/${check.childId}`);
  revalidatePath("/development");
}
