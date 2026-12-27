"use server";
import { MAX_IMAGE_BYTES, detectImage, isHexColor } from "@/lib/images";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession, hashPassword, verifyPassword } from "@/lib/auth";
import { findValidInvite } from "@/lib/invites";

export type FormState = { error?: string };

const MAX_FAILED = 5;
const LOCK_MINUTES = 15;

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const since = new Date(Date.now() - LOCK_MINUTES * 60_000);
  const failures = await db.loginAttempt.count({ where: { email, createdAt: { gte: since } } });
  if (failures >= MAX_FAILED) {
    return { error: `Too many failed attempts. Please wait ${LOCK_MINUTES} minutes and try again.` };
  }
  const user = await db.user.findUnique({ where: { email }, include: { setting: true } });
  if (!user || !user.active || !(await verifyPassword(password, user.passwordHash))) {
    await db.loginAttempt.create({ data: { email } });
    return { error: "Email or password is incorrect." };
  }
  // Only said after a correct password, so it does not reveal which emails have accounts.
  if (!user.setting.active) return { error: "Your setting's access to OMG has been switched off. Please contact OMG." };
  await db.loginAttempt.deleteMany({ where: { email } });
  await createSession(user.id);
  redirect("/");
}

const signupSchema = z.object({
  settingName: z.string().trim().min(1, "Enter the setting name."),
  address: z.string().trim().min(1, "Enter the setting address."),
  phone: z.string().trim().min(1, "Enter the setting phone number."),
  ofstedNumber: z.string().trim().optional(),
  name: z.string().trim().min(1, "Enter your full name."),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(10, "Password must be at least 10 characters."),
});

// New setting accounts need a valid invitation from the OMG team. SIGNUP_CODE,
// when set, is only for creating the first OMG team account; remove it after.
export async function signup(_: FormState, formData: FormData): Promise<FormState> {
  const token = String(formData.get("invite") ?? "");
  const invite = token ? await findValidInvite(token) : null;
  if (token && !invite) return { error: "This invitation has expired or has already been used. Please ask OMG for a new one." };
  if (!invite) {
    const code = process.env.SIGNUP_CODE;
    if (!code) return { error: "OMG is by invitation only. Please contact us." };
    if (String(formData.get("signupCode") ?? "").trim() !== code) return { error: "The sign-up code is not correct." };
  }
  const parsed = signupSchema.safeParse({ ...Object.fromEntries(formData), ...(invite && { email: invite.email }) });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  if (await db.user.findUnique({ where: { email: d.email } })) return { error: "An account with this email already exists. Try signing in." };
  // Optional logo: checked before the account is made, so a bad file doesn't leave a half-finished sign-up.
  const file = formData.get("logo");
  let logo: { data: Uint8Array<ArrayBuffer>; mimeType: string } | null = null;
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_IMAGE_BYTES) return { error: "The logo is over 5 MB. Please choose a smaller one, or add it later in Settings." };
    const bytes = new Uint8Array(await file.arrayBuffer());
    const mimeType = detectImage(bytes);
    if (!mimeType) return { error: "The logo must be a PNG, JPG or WebP picture." };
    logo = { data: bytes, mimeType };
  }
  const colour = String(formData.get("colour") ?? "").toLowerCase();
  const brandColor = logo && isHexColor(colour) ? colour : null;
  const user = await db.$transaction(async (tx) => {
    if (invite) {
      // Claim the invitation first, so the same link cannot be used twice at once.
      const claimed = await tx.invite.updateMany({ where: { id: invite.id, usedAt: null, revokedAt: null }, data: { usedAt: new Date() } });
      if (claimed.count !== 1) return null;
    }
    return tx.user.create({
      data: {
        name: d.name,
        email: d.email,
        passwordHash: await hashPassword(d.password),
        role: "OWNER",
        setting: { create: { name: d.settingName, address: d.address, phone: d.phone, ofstedNumber: d.ofstedNumber || null, brandColor, ...(logo && { logo: { create: logo } }) } },
      },
    });
  });
  if (!user) return { error: "This invitation has already been used. Please ask OMG for a new one." };
  await createSession(user.id);
  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
