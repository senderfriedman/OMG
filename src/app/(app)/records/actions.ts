"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireOwner } from "@/lib/auth";
import { localDateTime } from "@/lib/time";

export type FormState = { error?: string };

export async function correctAttendance(id: string, _: FormState, formData: FormData): Promise<FormState> {
  const user = await requireOwner();
  const rec = await db.attendance.findFirst({ where: { id, settingId: user.settingId } });
  if (!rec) return { error: "Record not found." };
  const day = rec.day.toISOString().slice(0, 10);
  const inT = String(formData.get("signIn") ?? "");
  const outT = String(formData.get("signOut") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  if (!/^\d{2}:\d{2}$/.test(inT)) return { error: "Enter the arrival time." };
  if (outT && !/^\d{2}:\d{2}$/.test(outT)) return { error: "Enter the leaving time as HH:MM." };
  if (!reason) return { error: "Give a reason for the correction." };
  const signInAt = localDateTime(day, inT);
  const signOutAt = outT ? localDateTime(day, outT) : null;
  if (signOutAt && signOutAt < signInAt) return { error: "Leaving time is before arrival time." };
  const droppedOffBy = String(formData.get("droppedOffBy") ?? "").trim();
  const collectedBy = String(formData.get("collectedBy") ?? "").trim();
  if (signOutAt && !collectedBy) return { error: "Enter who collected the child." };
  const stamp = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", dateStyle: "short", timeStyle: "short" }).format(new Date());
  const note = `Corrected by ${user.name} on ${stamp}: ${reason}`;
  await db.attendance.update({
    where: { id },
    data: {
      signInAt, signOutAt, droppedOffBy, collectedBy,
      signedOutById: signOutAt && !rec.signOutAt ? user.id : rec.signedOutById,
      notes: rec.notes ? `${rec.notes}\n${note}` : note,
    },
  });
  revalidatePath("/records");
  revalidatePath("/register");
  redirect(`/records?day=${day}`);
}
