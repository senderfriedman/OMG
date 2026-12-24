"use server";
import { revalidatePath } from "next/cache";
import type { RiskArea, RiskResult } from "@prisma/client";
import { db } from "@/lib/db";
import { requireOwner, requireUser } from "@/lib/auth";
import { dayToDate, localDay } from "@/lib/time";
import { ACTION_MAX, LABEL_MAX, NOTES_MAX, parseArea } from "@/lib/risk";

export type FormState = { error?: string; saved?: number };

const RESULTS: RiskResult[] = ["OK", "ISSUE", "NA"];

// Saves today's check. It can be changed again until the end of the day.
export async function saveRiskCheck(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const day = dayToDate(localDay());
  const items = await db.riskCheckItem.findMany({ where: { settingId: user.settingId, active: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  if (items.length === 0) return { error: "There are no items on your check list." };

  const entries: { area: RiskArea; label: string; result: RiskResult; action: string; sortOrder: number }[] = [];
  for (const [i, item] of items.entries()) {
    const result = formData.get(`result_${item.id}`) as RiskResult | null;
    if (!result || !RESULTS.includes(result)) return { error: `Choose OK, Issue or Not today for: ${item.label}` };
    const action = String(formData.get(`action_${item.id}`) ?? "").trim();
    if (result === "ISSUE" && !action) return { error: `Say what you did about the issue with: ${item.label}` };
    if (action.length > ACTION_MAX) return { error: `Keep each action under ${ACTION_MAX} characters.` };
    entries.push({ area: item.area, label: item.label, result, action: result === "ISSUE" ? action : "", sortOrder: i });
  }
  const notes = String(formData.get("notes") ?? "").trim();
  if (notes.length > NOTES_MAX) return { error: `Keep notes under ${NOTES_MAX} characters.` };

  await db.$transaction(async (tx) => {
    const a = await tx.riskAssessment.upsert({
      where: { settingId_day: { settingId: user.settingId, day } },
      create: { settingId: user.settingId, day, completedById: user.id, completedByName: user.name, notes },
      update: { completedById: user.id, completedByName: user.name, completedAt: new Date(), notes },
    });
    await tx.riskEntry.deleteMany({ where: { assessmentId: a.id } });
    await tx.riskEntry.createMany({ data: entries.map((e) => ({ ...e, assessmentId: a.id })) });
  });
  revalidatePath("/risk");
  revalidatePath("/register");
  return { saved: Date.now() };
}

export async function addRiskItem(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireOwner();
  const area = parseArea(formData.get("area"));
  const label = String(formData.get("label") ?? "").trim();
  if (!area) return { error: "Choose where this check applies." };
  if (!label) return { error: "Write what to check." };
  if (label.length > LABEL_MAX) return { error: `Keep it under ${LABEL_MAX} characters.` };
  const last = await db.riskCheckItem.findFirst({ where: { settingId: user.settingId }, orderBy: { sortOrder: "desc" } });
  await db.riskCheckItem.create({ data: { settingId: user.settingId, area, label, sortOrder: (last?.sortOrder ?? 0) + 1 } });
  revalidatePath("/risk");
  return { saved: Date.now() };
}

export async function setRiskItemActive(id: string, active: boolean) {
  const user = await requireOwner();
  await db.riskCheckItem.updateMany({ where: { id, settingId: user.settingId }, data: { active } });
  revalidatePath("/risk");
}
