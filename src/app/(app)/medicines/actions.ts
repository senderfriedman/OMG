"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dayToDate, isValidDay, localDateTime, localDay } from "@/lib/time";
import { parseInformMethod } from "@/lib/inform";

export type FormState = { error?: string; ok?: boolean };

const permissionSchema = z.object({
  childId: z.string().min(1, "Choose a child."),
  medicineName: z.string().trim().min(1, "Enter the name of the medicine."),
  prescribed: z.enum(["yes", "no"], { message: "Say whether the medicine is prescribed." }),
  dosage: z.string().trim().min(1, "Enter the dose and how to give it."),
  whenToGive: z.string().trim().min(1, "Enter when it should be given."),
  startDate: z.string().refine(isValidDay, "Enter the start date."),
  endDate: z.string().optional().refine((v) => !v || isValidDay(v), "Enter a valid end date."),
  parentName: z.string().trim().min(1, "Enter the parent or carer who gave permission."),
  permissionDate: z.string().refine(isValidDay, "Enter the date permission was given."),
  permissionForm: z.string().trim().min(1, "Say how the written permission was given."),
  notes: z.string().trim().default(""),
});

export async function createPermission(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = permissionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (formData.get("written") !== "on") return { error: "Medicine can only be given with the parent's written permission. Confirm you have it." };
  const d = parsed.data;
  const child = await db.child.findFirst({ where: { id: d.childId, settingId: user.settingId } });
  if (!child) return { error: "Choose a child." };
  if (d.endDate && d.endDate < d.startDate) return { error: "The end date is before the start date." };
  const p = await db.medicinePermission.create({
    data: {
      settingId: user.settingId, childId: child.id, medicineName: d.medicineName, prescribed: d.prescribed === "yes",
      dosage: d.dosage, whenToGive: d.whenToGive, startDate: dayToDate(d.startDate), endDate: d.endDate ? dayToDate(d.endDate) : null,
      parentName: d.parentName, permissionDate: dayToDate(d.permissionDate), permissionForm: d.permissionForm, notes: d.notes,
      recordedById: user.id,
    },
  });
  revalidatePath("/medicines");
  redirect(`/medicines/${p.id}`);
}

export async function recordDose(permissionId: string, _: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const p = await db.medicinePermission.findFirst({ where: { id: permissionId, settingId: user.settingId } });
  if (!p) return { error: "Permission not found." };
  const today = localDay();
  if (p.endedAt) return { error: "This permission has ended. Get new written permission before giving this medicine." };
  if (today < p.startDate.toISOString().slice(0, 10) || (p.endDate && today > p.endDate.toISOString().slice(0, 10))) {
    return { error: "Today is outside the dates on this permission. Get new written permission before giving this medicine." };
  }
  const dose = String(formData.get("dose") ?? "").trim();
  if (!dose) return { error: "Enter the dose given." };
  const t = String(formData.get("time") ?? "").trim();
  let givenAt = new Date();
  if (t) {
    if (!/^\d{2}:\d{2}$/.test(t)) return { error: "Enter the time as HH:MM." };
    givenAt = localDateTime(today, t);
    if (givenAt.getTime() > Date.now() + 60_000) return { error: "The time cannot be in the future." };
  }
  await db.medicineDose.create({
    data: { settingId: user.settingId, childId: p.childId, permissionId: p.id, givenAt, dose, notes: String(formData.get("notes") ?? "").trim(), givenById: user.id },
  });
  revalidatePath(`/medicines/${p.id}`);
  revalidatePath("/medicines");
  revalidatePath("/register");
  return { ok: true };
}

export async function markDoseInformed(doseId: string, formData: FormData) {
  const user = await requireUser();
  const how = parseInformMethod(formData.get("how"));
  if (!how) return;
  const dose = await db.medicineDose.findFirst({ where: { id: doseId, settingId: user.settingId, parentInformedAt: null } });
  if (!dose) return;
  await db.medicineDose.update({ where: { id: dose.id }, data: { parentInformedAt: new Date(), parentInformedHow: how, parentInformedById: user.id } });
  revalidatePath(`/medicines/${dose.permissionId}`);
  revalidatePath("/medicines");
  revalidatePath("/register");
}

export async function endPermission(permissionId: string) {
  const user = await requireUser();
  const p = await db.medicinePermission.findFirst({ where: { id: permissionId, settingId: user.settingId, endedAt: null } });
  if (!p) return;
  await db.medicinePermission.update({ where: { id: p.id }, data: { endedAt: new Date() } });
  revalidatePath(`/medicines/${p.id}`);
  revalidatePath("/medicines");
}
