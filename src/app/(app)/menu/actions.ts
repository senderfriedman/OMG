"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dayToDate, isValidDay, weekStart } from "@/lib/time";
import { MEAL_MAX, MEALS } from "./meals";

export type FormState = { error?: string; saved?: number };

function readMeals(formData: FormData, prefix = "") {
  const data = Object.fromEntries(MEALS.map((m) => [m.key, String(formData.get(prefix + m.key) ?? "").trim()])) as Record<(typeof MEALS)[number]["key"], string>;
  const tooLong = Object.values(data).some((v) => v.length > MEAL_MAX);
  return { data, tooLong };
}

// The weekly menu: one row per weekday, Monday to Friday. It repeats every week.
export async function saveWeeklyMenu(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const rows = [1, 2, 3, 4, 5].map((weekday) => ({ weekday, ...readMeals(formData, `d${weekday}-`) }));
  if (rows.some((r) => r.tooLong)) return { error: `Keep each meal under ${MEAL_MAX} characters.` };
  await db.$transaction(rows.map(({ weekday, data }) => db.menuWeekday.upsert({
    where: { settingId_weekday: { settingId: user.settingId, weekday } },
    create: { settingId: user.settingId, weekday, ...data },
    update: data,
  })));
  revalidatePath("/menu");
  revalidatePath("/");
  return { saved: Date.now() };
}

// A change for one date only; the weekly menu carries on as normal on other weeks.
export async function saveMenuDay(day: string, _: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!isValidDay(day)) return { error: "Invalid date." };
  const { data, tooLong } = readMeals(formData);
  if (tooLong) return { error: `Keep each meal under ${MEAL_MAX} characters.` };
  const notes = String(formData.get("notes") ?? "").trim().slice(0, 300);
  await db.menuDay.upsert({
    where: { settingId_day: { settingId: user.settingId, day: dayToDate(day) } },
    create: { settingId: user.settingId, day: dayToDate(day), ...data, notes },
    update: { ...data, notes },
  });
  revalidatePath("/menu");
  revalidatePath("/");
  redirect(`/menu?week=${weekStart(day)}`);
}

export async function resetMenuDay(day: string) {
  const user = await requireUser();
  if (!isValidDay(day)) return;
  await db.menuDay.deleteMany({ where: { settingId: user.settingId, day: dayToDate(day) } });
  revalidatePath("/menu");
  revalidatePath("/");
  redirect(`/menu?week=${weekStart(day)}`);
}
