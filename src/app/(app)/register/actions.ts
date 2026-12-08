"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dayToDate, localDateTime, localDay } from "@/lib/time";

export type RowState = { error?: string };

/** Blank time = now. Otherwise HH:mm today (UK time), not in the future. */
function resolveTime(raw: FormDataEntryValue | null): Date | { error: string } {
  const value = String(raw ?? "").trim();
  if (!value) return new Date();
  if (!/^\d{2}:\d{2}$/.test(value)) return { error: "Enter the time as HH:MM." };
  const at = localDateTime(localDay(), value);
  if (at.getTime() > Date.now() + 60_000) return { error: "The time cannot be in the future." };
  return at;
}

export async function signInChild(childId: string, _: RowState, formData: FormData): Promise<RowState> {
  const user = await requireUser();
  const child = await db.child.findFirst({ where: { id: childId, settingId: user.settingId }, include: { keyPerson: true } });
  if (!child) return { error: "Child not found." };
  const day = dayToDate(localDay());
  const open = await db.attendance.findFirst({ where: { childId, day, signOutAt: null } });
  if (open) return { error: `${child.firstName} is already signed in.` };
  const at = resolveTime(formData.get("time"));
  if ("error" in at) return at;
  const droppedOffBy = String(formData.get("droppedOffBy") ?? "").trim();
  if (!droppedOffBy) return { error: "Enter who dropped the child off." };
  await db.attendance.create({
    data: {
      settingId: user.settingId,
      childId,
      day,
      signInAt: at,
      droppedOffBy,
      keyPersonName: child.keyPerson?.name ?? "",
      signedInById: user.id,
    },
  });
  revalidatePath("/register");
  return {};
}

export async function signOutChild(attendanceId: string, _: RowState, formData: FormData): Promise<RowState> {
  const user = await requireUser();
  const record = await db.attendance.findFirst({
    where: { id: attendanceId, settingId: user.settingId, signOutAt: null },
    include: { child: { include: { contacts: true } } },
  });
  if (!record) return { error: "This child is not signed in." };
  const at = resolveTime(formData.get("time"));
  if ("error" in at) return at;
  if (at < record.signInAt) return { error: "Sign-out time is before the sign-in time." };

  const choice = String(formData.get("collector") ?? "");
  let collectedBy = "";
  let notAuthorised = false;
  if (choice === "__other") {
    collectedBy = String(formData.get("otherCollector") ?? "").trim();
    if (!collectedBy) return { error: "Enter the name of the person collecting." };
    if (formData.get("confirmed") !== "on") {
      return { error: "This person is not on the child's collection list. Confirm you have checked with the parent (or the collection password) before releasing the child." };
    }
    notAuthorised = true;
  } else {
    const contact = record.child.contacts.find((c) => c.id === choice && c.canCollect);
    if (!contact) return { error: "Choose who is collecting." };
    collectedBy = `${contact.name} (${contact.relationship})`;
  }

  await db.attendance.update({
    where: { id: record.id },
    data: { signOutAt: at, collectedBy, collectorNotAuthorised: notAuthorised, signedOutById: user.id },
  });
  revalidatePath("/register");
  return {};
}

export async function startDuty(userId: string) {
  const user = await requireUser();
  const staff = await db.user.findFirst({ where: { id: userId, settingId: user.settingId, active: true } });
  if (!staff) return;
  const day = dayToDate(localDay());
  const open = await db.staffAttendance.findFirst({ where: { userId, day, endAt: null } });
  if (open) return;
  await db.staffAttendance.create({ data: { settingId: user.settingId, userId, day, startAt: new Date() } });
  revalidatePath("/register");
}

export async function endDuty(staffAttendanceId: string) {
  const user = await requireUser();
  const rec = await db.staffAttendance.findFirst({ where: { id: staffAttendanceId, settingId: user.settingId, endAt: null } });
  if (!rec) return;
  await db.staffAttendance.update({ where: { id: rec.id }, data: { endAt: new Date() } });
  revalidatePath("/register");
}
