"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dayToDate, isValidDay, weekStart } from "@/lib/time";
import { MEALS } from "./meals";

export type FormState = { error?: string };

export async function saveMenuDay(day: string, _: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!isValidDay(day)) return { error: "Invalid date." };
  const data = Object.fromEntries(MEALS.map((m) => [m.key, String(formData.get(m.key) ?? "").trim()])) as Record<(typeof MEALS)[number]["key"], string>;
  const notes = String(formData.get("notes") ?? "").trim();
  await db.menuDay.upsert({
    where: { settingId_day: { settingId: user.settingId, day: dayToDate(day) } },
    create: { settingId: user.settingId, day: dayToDate(day), ...data, notes },
    update: { ...data, notes },
  });
  revalidatePath("/menu");
  redirect(`/menu?week=${weekStart(day)}`);
}
