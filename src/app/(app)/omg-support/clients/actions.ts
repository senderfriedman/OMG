"use server";
import { sendSms, smsProvider } from "@/lib/sms";
import { ukMobile } from "@/lib/daily-text";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireSupportTeam } from "@/lib/support";
import { createInvite, inviteUrl } from "@/lib/invites";

export type InviteState = { error?: string; link?: string; email?: string; made?: number };

const schema = z.object({
  email: z.string().trim().toLowerCase().email("Enter the client's email address."),
  note: z.string().trim().max(150, "Keep the note under 150 characters."),
});

export async function inviteClient(_: InviteState, formData: FormData): Promise<InviteState> {
  const user = await requireSupportTeam();
  const parsed = schema.safeParse({ email: formData.get("email") ?? "", note: formData.get("note") ?? "" });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { email, note } = parsed.data;
  if (await db.user.findUnique({ where: { email } })) return { error: "Someone already has an account with this email." };
  // A new invitation replaces any earlier unused one for the same email.
  await db.invite.updateMany({ where: { email, usedAt: null, revokedAt: null }, data: { revokedAt: new Date() } });
  const { token } = await createInvite(email, note, user.id);
  revalidatePath("/omg-support/clients");
  return { link: await inviteUrl(token), email, made: Date.now() };
}

export async function revokeInvite(id: string) {
  await requireSupportTeam();
  await db.invite.updateMany({ where: { id, usedAt: null, revokedAt: null }, data: { revokedAt: new Date() } });
  revalidatePath("/omg-support/clients");
}

// Switching a client off signs out everyone in that setting and stops them signing in.
export async function setClientActive(settingId: string, active: boolean) {
  const user = await requireSupportTeam();
  if (settingId === user.settingId) return;
  await db.setting.update({ where: { id: settingId }, data: { active } });
  if (!active) await db.session.deleteMany({ where: { user: { settingId } } });
  revalidatePath("/omg-support/clients");
}

// The daily-text add-on is paid for by the client, so OMG switches it on per setting.
export async function setTextAddon(settingId: string, on: boolean) {
  await requireSupportTeam();
  await db.setting.update({ where: { id: settingId }, data: { textAddon: on } });
  revalidatePath("/omg-support/clients");
}

export type TestTextState = { result?: string; ok?: boolean };

// Sends a one-off test text to check the SMS Works connection, and shows exactly what came back.
export async function sendTestText(_: TestTextState, formData: FormData): Promise<TestTextState> {
  await requireSupportTeam();
  const to = ukMobile(String(formData.get("to") ?? ""));
  if (!to) return { ok: false, result: "Enter a UK mobile number, like 07700 900123." };
  const r = await sendSms("OMG", to, "Test text from the OMG app. If you can read this, daily texts are working.");
  return r.ok ? { ok: true, result: `Sent through ${smsProvider()} (reference ${r.ref || "none given"}). It should arrive within a minute.` } : { ok: false, result: r.error };
}
