"use server";
import { db } from "@/lib/db";
import { hashToken } from "@/lib/auth";
import { localDay } from "@/lib/time";
import { parseAnswers, type Question } from "@/lib/feedback";
import { pushRatingsToSmartSuite } from "@/lib/feedback-send";
import type { Prisma } from "@prisma/client";

export type SurveyState = { error?: string; done?: boolean };

export async function submitSurvey(token: string, _: SurveyState, formData: FormData): Promise<SurveyState> {
  const invite = await db.feedbackInvite.findUnique({ where: { tokenHash: hashToken(token) }, include: { round: true } });
  if (!invite) return { error: "This link isn't valid." };
  if (invite.used) return { error: "Feedback has already been sent from this link. Thank you!" };
  if (invite.round.closesAt < new Date()) return { error: "Sorry, this survey has closed." };
  const parsed = parseAnswers(invite.round.questions as unknown as Question[], (k) => String(formData.get(k) ?? ""));
  if ("error" in parsed) return { error: parsed.error };
  // Mark the link used and save the answers in one go. The answers don't point back to the link.
  const claimed = await db.$transaction(async (tx) => {
    const r = await tx.feedbackInvite.updateMany({ where: { id: invite.id, used: false }, data: { used: true } });
    if (!r.count) return false;
    await tx.feedbackResponse.create({
      data: {
        roundId: invite.roundId, settingId: invite.round.settingId, submittedOn: new Date(`${localDay()}T00:00:00Z`),
        overall: parsed.overall, name: parsed.name, answers: parsed.answers as Prisma.InputJsonValue,
      },
    });
    return true;
  });
  if (!claimed) return { error: "Feedback has already been sent from this link. Thank you!" };
  pushRatingsToSmartSuite(invite.round.settingId).catch(() => {});
  return { done: true };
}
