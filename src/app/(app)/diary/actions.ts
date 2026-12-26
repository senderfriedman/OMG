"use server";
import { revalidatePath } from "next/cache";
import type { AmountEaten, MealTime } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dayToDate, localDay, resolveTime } from "@/lib/time";
import { AMOUNTS, BOTTLE_MAX_ML, FOOD_MAX, MEALS, NOTE_MAX } from "@/lib/diary";
import { sendDailyTexts } from "@/lib/daily-text-send";

export type DiaryState = { error?: string; ok?: number };

async function ownChild(childId: string) {
  const user = await requireUser();
  const child = await db.child.findFirst({ where: { id: childId, settingId: user.settingId }, select: { id: true } });
  return child ? user : null;
}
const done = (childId: string) => revalidatePath(`/diary/${childId}`);

// Recording the same food again for the same meal replaces the earlier amount.
export async function addMeal(childId: string, _: DiaryState, formData: FormData): Promise<DiaryState> {
  const user = await ownChild(childId);
  if (!user) return { error: "Child not found." };
  const meal = formData.get("meal") as MealTime;
  const amount = formData.get("amount") as AmountEaten;
  const food = String(formData.get("food") ?? "").trim();
  if (!MEALS.some((m) => m.value === meal)) return { error: "Choose the meal." };
  if (!AMOUNTS.includes(amount)) return { error: "Choose how much was eaten." };
  if (!food) return { error: "Write what the food was." };
  if (food.length > FOOD_MAX) return { error: `Keep it under ${FOOD_MAX} characters.` };
  const day = dayToDate(localDay());
  await db.$transaction([
    db.diaryMeal.deleteMany({ where: { childId, day, meal, food } }),
    db.diaryMeal.create({ data: { settingId: user.settingId, childId, day, meal, food, amount, recordedBy: user.name } }),
  ]);
  done(childId);
  return { ok: Date.now() };
}

export async function deleteMeal(childId: string, id: string) {
  const user = await ownChild(childId);
  if (!user) return;
  await db.diaryMeal.deleteMany({ where: { id, childId, settingId: user.settingId, day: dayToDate(localDay()) } });
  done(childId);
}

export async function startSleep(childId: string, _: DiaryState, formData: FormData): Promise<DiaryState> {
  const user = await ownChild(childId);
  if (!user) return { error: "Child not found." };
  const at = resolveTime(formData.get("time"));
  if ("error" in at) return at;
  const day = dayToDate(localDay());
  const open = await db.diarySleep.findFirst({ where: { childId, day, endAt: null } });
  if (open) return { error: "This child is already asleep. Record when they woke up first." };
  await db.diarySleep.create({ data: { settingId: user.settingId, childId, day, startAt: at, recordedBy: user.name } });
  done(childId);
  return { ok: Date.now() };
}

export async function endSleep(childId: string, sleepId: string, _: DiaryState, formData: FormData): Promise<DiaryState> {
  const user = await ownChild(childId);
  if (!user) return { error: "Child not found." };
  const at = resolveTime(formData.get("time"));
  if ("error" in at) return at;
  const sleep = await db.diarySleep.findFirst({ where: { id: sleepId, childId, settingId: user.settingId, endAt: null } });
  if (!sleep) return { error: "This nap has already ended." };
  if (at <= sleep.startAt) return { error: "The waking time must be after they fell asleep." };
  await db.diarySleep.update({ where: { id: sleep.id }, data: { endAt: at } });
  done(childId);
  return { ok: Date.now() };
}

export async function deleteSleep(childId: string, id: string) {
  const user = await ownChild(childId);
  if (!user) return;
  await db.diarySleep.deleteMany({ where: { id, childId, settingId: user.settingId, day: dayToDate(localDay()) } });
  done(childId);
}

// Sends today's summary again, e.g. after a failed text or a late correction.
export async function resendDailyText(childId: string) {
  const user = await ownChild(childId);
  if (!user || !user.setting.textAddon) return;
  await sendDailyTexts(user.settingId, childId, dayToDate(localDay()));
  done(childId);
}

export async function addBottle(childId: string, _: DiaryState, formData: FormData): Promise<DiaryState> {
  const user = await ownChild(childId);
  if (!user) return { error: "Child not found." };
  const at = resolveTime(formData.get("time"));
  if ("error" in at) return at;
  const ml = Number(String(formData.get("ml") ?? "").trim());
  if (!Number.isInteger(ml) || ml < 1 || ml > BOTTLE_MAX_ML) return { error: `Enter how many ml, from 1 to ${BOTTLE_MAX_ML}.` };
  await db.diaryBottle.create({ data: { settingId: user.settingId, childId, day: dayToDate(localDay()), at, ml, recordedBy: user.name } });
  done(childId);
  return { ok: Date.now() };
}

export async function deleteBottle(childId: string, id: string) {
  const user = await ownChild(childId);
  if (!user) return;
  await db.diaryBottle.deleteMany({ where: { id, childId, settingId: user.settingId, day: dayToDate(localDay()) } });
  done(childId);
}

export async function saveNote(childId: string, _: DiaryState, formData: FormData): Promise<DiaryState> {
  const user = await ownChild(childId);
  if (!user) return { error: "Child not found." };
  const text = String(formData.get("note") ?? "").trim();
  if (text.length > NOTE_MAX) return { error: `Keep notes under ${NOTE_MAX} characters, so the text to parents stays short.` };
  const day = dayToDate(localDay());
  if (!text) await db.diaryNote.deleteMany({ where: { childId, day } });
  else await db.diaryNote.upsert({
    where: { childId_day: { childId, day } },
    create: { settingId: user.settingId, childId, day, text, updatedBy: user.name },
    update: { text, updatedBy: user.name },
  });
  done(childId);
  return { ok: Date.now() };
}
