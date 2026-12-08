"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession, hashPassword, verifyPassword } from "@/lib/auth";

export type FormState = { error?: string };

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !user.active || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "Email or password is incorrect." };
  }
  await createSession(user.id);
  redirect("/register");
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

export async function signup(_: FormState, formData: FormData): Promise<FormState> {
  if (process.env.ALLOW_SIGNUP !== "true") return { error: "New accounts are created by OMG. Please contact us." };
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  if (await db.user.findUnique({ where: { email: d.email } })) return { error: "An account with this email already exists." };
  const user = await db.user.create({
    data: {
      name: d.name,
      email: d.email,
      passwordHash: await hashPassword(d.password),
      role: "OWNER",
      setting: { create: { name: d.settingName, address: d.address, phone: d.phone, ofstedNumber: d.ofstedNumber || null } },
    },
  });
  await createSession(user.id);
  redirect("/register");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
