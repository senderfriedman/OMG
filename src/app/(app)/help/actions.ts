"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { MESSAGE_MAX, SUBJECT_MAX, parseType } from "@/lib/support";
import type { ReplyState } from "@/components/support/ReplyForm";

export type FormState = { error?: string };

export async function openCase(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const type = parseType(formData.get("type"));
  const subject = String(formData.get("subject") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  if (!type) return { error: "Choose whether this is a problem or a feature request." };
  if (!subject) return { error: "Give your case a short title." };
  if (subject.length > SUBJECT_MAX) return { error: `Keep the title under ${SUBJECT_MAX} characters.` };
  if (!body) return { error: "Tell us the details." };
  if (body.length > MESSAGE_MAX) return { error: `Keep the details under ${MESSAGE_MAX} characters.` };
  const c = await db.supportCase.create({
    data: {
      settingId: user.settingId,
      type,
      subject,
      createdById: user.id,
      messages: { create: { authorId: user.id, authorName: user.name, body } },
    },
  });
  revalidatePath("/help");
  redirect(`/help/${c.id}`);
}

// A reply from the setting. Replying to a closed case opens it again.
export async function replyToCase(id: string, _: ReplyState, formData: FormData): Promise<ReplyState> {
  const user = await requireUser();
  const c = await db.supportCase.findFirst({ where: { id, settingId: user.settingId } });
  if (!c) return { error: "Case not found." };
  const body = String(formData.get("body") ?? "").trim();
  if (!body) return { error: "Write your reply." };
  if (body.length > MESSAGE_MAX) return { error: `Keep your reply under ${MESSAGE_MAX} characters.` };
  await db.supportCase.update({
    where: { id },
    data: {
      status: c.status === "CLOSED" ? "OPEN" : c.status,
      messages: { create: { authorId: user.id, authorName: user.name, body } },
    },
  });
  revalidatePath(`/help/${id}`);
  return { sent: Date.now() };
}

export async function closeOwnCase(id: string) {
  const user = await requireUser();
  const c = await db.supportCase.findFirst({ where: { id, settingId: user.settingId } });
  if (!c || c.status === "CLOSED") return;
  await db.supportCase.update({ where: { id }, data: { status: "CLOSED" } });
  revalidatePath(`/help/${id}`);
}
