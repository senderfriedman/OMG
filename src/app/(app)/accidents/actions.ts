"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dayToDate, isValidDay, parseLocalInput } from "@/lib/time";
import { parseInformMethod } from "@/lib/inform";

export type FormState = { error?: string };

const schema = z.object({
  childId: z.string().min(1, "Choose a child."),
  occurredAt: z.string().min(1, "Enter when it happened."),
  location: z.string().trim().min(1, "Enter where it happened."),
  whatHappened: z.string().trim().min(1, "Describe what happened."),
  injury: z.string().trim().min(1, "Describe the injury (or write 'No visible injury')."),
  firstAid: z.string().trim().min(1, "Describe the first aid given (or write 'None needed')."),
});

export async function createAccident(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const child = await db.child.findFirst({ where: { id: d.childId, settingId: user.settingId } });
  if (!child) return { error: "Choose a child." };
  const occurredAt = parseLocalInput(d.occurredAt);
  if (!occurredAt) return { error: "Enter when it happened." };
  if (occurredAt.getTime() > Date.now() + 60_000) return { error: "The time cannot be in the future." };
  const a = await db.accident.create({
    data: {
      settingId: user.settingId, childId: child.id, occurredAt, location: d.location, whatHappened: d.whatHappened,
      injury: d.injury, firstAid: d.firstAid, serious: formData.get("serious") === "on", recordedById: user.id,
    },
  });
  revalidatePath("/accidents");
  revalidatePath("/register");
  redirect(`/accidents/${a.id}`);
}

async function own(id: string) {
  const user = await requireUser();
  const a = await db.accident.findFirst({ where: { id, settingId: user.settingId } });
  return { user, a };
}

function refresh(id: string) {
  revalidatePath(`/accidents/${id}`);
  revalidatePath("/accidents");
  revalidatePath("/register");
}

export async function markAccidentInformed(id: string, formData: FormData) {
  const { user, a } = await own(id);
  const how = parseInformMethod(formData.get("how"));
  if (!a || a.parentInformedAt || !how) return;
  await db.accident.update({ where: { id }, data: { parentInformedAt: new Date(), parentInformedHow: how, parentInformedById: user.id } });
  refresh(id);
}

export async function setSerious(id: string, serious: boolean) {
  const { a } = await own(id);
  if (!a || a.ofstedNotifiedAt || a.agencyNotifiedAt) return;
  await db.accident.update({ where: { id }, data: { serious } });
  refresh(id);
}

export async function recordOfstedNotified(id: string, formData: FormData) {
  const { a } = await own(id);
  const day = String(formData.get("date") ?? "");
  if (!a || !a.serious || !isValidDay(day)) return;
  await db.accident.update({ where: { id }, data: { ofstedNotifiedAt: dayToDate(day), ofstedReference: String(formData.get("reference") ?? "").trim() } });
  refresh(id);
}

export async function recordAgencyNotified(id: string, formData: FormData) {
  const { a } = await own(id);
  const day = String(formData.get("date") ?? "");
  if (!a || !a.serious || !isValidDay(day)) return;
  await db.accident.update({ where: { id }, data: { agencyNotifiedAt: dayToDate(day) } });
  refresh(id);
}
