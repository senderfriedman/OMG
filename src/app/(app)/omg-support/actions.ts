"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { MESSAGE_MAX, parseStatus, requireSupportTeam } from "@/lib/support";
import type { ReplyState } from "@/components/support/ReplyForm";

// OMG team: reply to any setting's case and/or change its status.
export async function supportUpdate(id: string, _: ReplyState, formData: FormData): Promise<ReplyState> {
  const user = await requireSupportTeam();
  const c = await db.supportCase.findUnique({ where: { id } });
  if (!c) return { error: "Case not found." };
  const body = String(formData.get("body") ?? "").trim();
  const status = parseStatus(formData.get("status")) ?? c.status;
  if (body.length > MESSAGE_MAX) return { error: `Keep the reply under ${MESSAGE_MAX} characters.` };
  if (!body && status === c.status) return { error: "Write a reply or change the status." };
  await db.supportCase.update({
    where: { id },
    data: {
      status,
      ...(body && { messages: { create: { authorId: user.id, authorName: user.name, body, fromSupport: true } } }),
    },
  });
  revalidatePath(`/omg-support/${id}`);
  revalidatePath("/omg-support");
  return { sent: Date.now() };
}
