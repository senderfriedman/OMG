"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireOwner } from "@/lib/auth";
import { CHECKLIST } from "@/lib/readiness";
import { dayToDate, isValidDay, localDay } from "@/lib/time";

export type FormState = { error?: string; saved?: number };

export async function saveChecklist(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireOwner();
  const today = localDay();
  const rows = [];
  for (const def of CHECKLIST) {
    const done = formData.get(`done_${def.key}`) === "on";
    const raw = String(formData.get(`date_${def.key}`) ?? "");
    if (raw && !isValidDay(raw)) return { error: `Check the date for "${def.title}".` };
    if (raw && def.date?.kind !== "renewal" && raw > today) return { error: `The date for "${def.title}" can't be in the future.` };
    rows.push({ key: def.key, done, date: def.date && raw ? dayToDate(raw) : null });
  }
  await db.$transaction(
    rows.map((r) =>
      db.readinessCheck.upsert({
        where: { settingId_key: { settingId: user.settingId, key: r.key } },
        create: { settingId: user.settingId, ...r },
        update: { done: r.done, date: r.date },
      }),
    ),
  );
  revalidatePath("/", "layout");
  return { saved: Date.now() };
}
