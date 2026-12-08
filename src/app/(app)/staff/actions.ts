"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { hashPassword, requireOwner } from "@/lib/auth";

export type FormState = { error?: string; ok?: string };

const schema = z.object({
  name: z.string().trim().min(1, "Enter the assistant's name."),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(10, "Temporary password must be at least 10 characters."),
});

export async function addAssistant(_: FormState, formData: FormData): Promise<FormState> {
  const owner = await requireOwner();
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  if (await db.user.findUnique({ where: { email: d.email } })) return { error: "An account with this email already exists." };
  await db.user.create({ data: { settingId: owner.settingId, name: d.name, email: d.email, role: "ASSISTANT", passwordHash: await hashPassword(d.password) } });
  revalidatePath("/staff");
  return { ok: `${d.name} can now sign in with ${d.email} and the temporary password you set.` };
}

export async function setActive(userId: string, active: boolean) {
  const owner = await requireOwner();
  const u = await db.user.findFirst({ where: { id: userId, settingId: owner.settingId, role: "ASSISTANT" } });
  if (!u) return;
  await db.user.update({ where: { id: u.id }, data: { active } });
  if (!active) await db.session.deleteMany({ where: { userId: u.id } });
  revalidatePath("/staff");
}
