"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dayToDate, isValidDay, weekStart } from "@/lib/time";
import { parseAreas } from "@/lib/eyfs";
import { isSession } from "@/lib/sessions";

export type FormState = { error?: string };

function parse(formData: FormData) {
  const day = String(formData.get("day") ?? "");
  const time = String(formData.get("time") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const session = formData.get("session");
  if (!isValidDay(day)) return { error: "Choose the day." } as const;
  if (!isSession(session)) return { error: "Choose morning or afternoon." } as const;
  if (time && !/^\d{2}:\d{2}$/.test(time)) return { error: "Enter the time as HH:MM, or leave it blank." } as const;
  if (time && (session === "MORNING") !== time < "12:00") return { error: session === "MORNING" ? "A morning activity needs a time before 12:00." : "An afternoon activity needs a time from 12:00." } as const;
  if (!title) return { error: "Give the activity a name." } as const;
  return { data: { day: dayToDate(day), session, time, title, details: String(formData.get("details") ?? "").trim(), areas: parseAreas(formData) }, day } as const;
}

export async function createActivity(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const r = parse(formData);
  if ("error" in r) return { error: r.error };
  await db.plannedActivity.create({ data: { ...r.data, settingId: user.settingId, createdById: user.id } });
  revalidatePath("/planner");
  revalidatePath("/");
  redirect(`/planner?view=week&week=${weekStart(r.day)}`);
}

export async function updateActivity(id: string, _: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const existing = await db.plannedActivity.findFirst({ where: { id, settingId: user.settingId } });
  if (!existing) return { error: "Activity not found." };
  const r = parse(formData);
  if ("error" in r) return { error: r.error };
  await db.plannedActivity.update({ where: { id }, data: r.data });
  revalidatePath("/planner");
  revalidatePath("/");
  redirect(`/planner?view=week&week=${weekStart(r.day)}`);
}

export async function deleteActivity(id: string) {
  const user = await requireUser();
  const a = await db.plannedActivity.findFirst({ where: { id, settingId: user.settingId } });
  if (!a) return;
  await db.plannedActivity.delete({ where: { id } });
  revalidatePath("/planner");
  revalidatePath("/");
}

export type ThemeState = { error?: string; saved?: number };

// The theme for a week. Saving an empty theme removes it.
export async function saveWeekTheme(monday: string, _: ThemeState, formData: FormData): Promise<ThemeState> {
  const user = await requireUser();
  if (!isValidDay(monday)) return { error: "Invalid week." };
  const weekStartDate = dayToDate(weekStart(monday));
  const theme = String(formData.get("theme") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();
  if (theme.length > 80) return { error: "Keep the theme under 80 characters." };
  if (notes.length > 500) return { error: "Keep the notes under 500 characters." };
  if (!theme && !notes) {
    await db.weekTheme.deleteMany({ where: { settingId: user.settingId, weekStart: weekStartDate } });
  } else {
    if (!theme) return { error: "Give the week a theme, or clear both boxes to remove it." };
    await db.weekTheme.upsert({
      where: { settingId_weekStart: { settingId: user.settingId, weekStart: weekStartDate } },
      create: { settingId: user.settingId, weekStart: weekStartDate, theme, notes },
      update: { theme, notes },
    });
  }
  revalidatePath("/planner");
  revalidatePath("/");
  return { saved: Date.now() };
}
