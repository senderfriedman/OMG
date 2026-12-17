"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dayToDate, isValidDay, weekStart } from "@/lib/time";
import { parseAreas } from "@/lib/eyfs";

export type FormState = { error?: string };

function parse(formData: FormData) {
  const day = String(formData.get("day") ?? "");
  const time = String(formData.get("time") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  if (!isValidDay(day)) return { error: "Choose the day." } as const;
  if (time && !/^\d{2}:\d{2}$/.test(time)) return { error: "Enter the time as HH:MM, or leave it blank." } as const;
  if (!title) return { error: "Give the activity a name." } as const;
  return { data: { day: dayToDate(day), time, title, details: String(formData.get("details") ?? "").trim(), areas: parseAreas(formData) }, day } as const;
}

export async function createActivity(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const r = parse(formData);
  if ("error" in r) return { error: r.error };
  await db.plannedActivity.create({ data: { ...r.data, settingId: user.settingId, createdById: user.id } });
  revalidatePath("/planner");
  redirect(`/planner?week=${weekStart(r.day)}`);
}

export async function updateActivity(id: string, _: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const existing = await db.plannedActivity.findFirst({ where: { id, settingId: user.settingId } });
  if (!existing) return { error: "Activity not found." };
  const r = parse(formData);
  if ("error" in r) return { error: r.error };
  await db.plannedActivity.update({ where: { id }, data: r.data });
  revalidatePath("/planner");
  redirect(`/planner?week=${weekStart(r.day)}`);
}

export async function deleteActivity(id: string) {
  const user = await requireUser();
  const a = await db.plannedActivity.findFirst({ where: { id, settingId: user.settingId } });
  if (!a) return;
  await db.plannedActivity.delete({ where: { id } });
  revalidatePath("/planner");
}
