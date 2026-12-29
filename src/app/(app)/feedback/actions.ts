"use server";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireOwner } from "@/lib/auth";
import { MAX_QUESTIONS, STARTER_QUESTIONS, parseOptions } from "@/lib/feedback";
import { resendFailed, sendSurvey } from "@/lib/feedback-send";

export type State = { error?: string; ok?: string };

async function baseUrl() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  return `${h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")}://${host}`;
}

const sendMessage = (r: { sent: number; failed: number; firstError?: string }) =>
  r.failed === 0 ? { ok: `Sent to ${r.sent} parent${r.sent === 1 ? "" : "s"}.` }
    : { error: `Sent to ${r.sent}; ${r.failed} didn't go: ${r.firstError ?? "unknown error"}` };

export async function sendNow(): Promise<State> {
  const user = await requireOwner();
  const r = await sendSurvey({ settingId: user.settingId, sentByName: user.name, baseUrl: await baseUrl() });
  revalidatePath("/feedback");
  if (!r) return { error: "Already sent." };
  if ("error" in r) return { error: r.error };
  return sendMessage(r);
}

export async function retryFailed(roundId: string): Promise<State> {
  const user = await requireOwner();
  const round = await db.feedbackRound.findFirst({ where: { id: roundId, settingId: user.settingId } });
  if (!round) return { error: "Survey not found." };
  const r = await resendFailed(roundId, await baseUrl());
  revalidatePath(`/feedback/${roundId}`);
  return sendMessage(r);
}

const scheduleSchema = z.object({
  schedule: z.enum(["MANUAL", "TERMLY", "YEARLY"]),
  yearlyOn: z.string().trim().default(""),
  intro: z.string().trim().max(600, "Keep your message under 600 characters.").default(""),
});

export async function saveSurveySettings(_: State, formData: FormData): Promise<State> {
  const user = await requireOwner();
  const parsed = scheduleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { schedule, intro } = parsed.data;
  // The date picker gives YYYY-MM-DD; only the month and day matter.
  const yearlyOn = parsed.data.yearlyOn.match(/^\d{4}-(\d{2}-\d{2})$/)?.[1] ?? "";
  if (schedule === "YEARLY" && !yearlyOn) return { error: "Choose the date to send the yearly survey." };
  await db.setting.update({ where: { id: user.settingId }, data: { feedbackSchedule: schedule, feedbackYearlyOn: schedule === "YEARLY" ? yearlyOn : "", feedbackIntro: intro } });
  revalidatePath("/feedback");
  return { ok: "Saved." };
}

export async function saveActionNotes(roundId: string, _: State, formData: FormData): Promise<State> {
  const user = await requireOwner();
  const notes = String(formData.get("actionNotes") ?? "").trim().slice(0, 3000);
  const r = await db.feedbackRound.updateMany({ where: { id: roundId, settingId: user.settingId }, data: { actionNotes: notes } });
  if (!r.count) return { error: "Survey not found." };
  revalidatePath(`/feedback/${roundId}`);
  return { ok: "Saved." };
}

// ---- Questions ----

const questionSchema = z.object({
  text: z.string().trim().min(1, "Write the question.").max(200, "Keep the question under 200 characters."),
  kind: z.enum(["RATING", "YES_NO", "CHOICE", "SHORT", "LONG"]),
  options: z.string().default(""),
});

function readQuestion(formData: FormData) {
  const parsed = questionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message } as const;
  const options = parsed.data.kind === "CHOICE" ? parseOptions(parsed.data.options) : [];
  if (parsed.data.kind === "CHOICE" && options.length < 2) return { error: "Give at least two options, one per line." } as const;
  return { data: { text: parsed.data.text, kind: parsed.data.kind, options, required: formData.get("required") === "on" } } as const;
}

export async function addQuestion(_: State, formData: FormData): Promise<State> {
  const user = await requireOwner();
  const q = readQuestion(formData);
  if ("error" in q) return { error: q.error };
  const count = await db.feedbackQuestion.count({ where: { settingId: user.settingId } });
  if (count >= MAX_QUESTIONS) return { error: `You can ask up to ${MAX_QUESTIONS} questions.` };
  await db.feedbackQuestion.create({ data: { ...q.data, settingId: user.settingId, sortOrder: count } });
  revalidatePath("/feedback/questions");
  return { ok: "Question added." };
}

export async function updateQuestion(id: string, _: State, formData: FormData): Promise<State> {
  const user = await requireOwner();
  const q = readQuestion(formData);
  if ("error" in q) return { error: q.error };
  const r = await db.feedbackQuestion.updateMany({ where: { id, settingId: user.settingId }, data: q.data });
  if (!r.count) return { error: "Question not found." };
  revalidatePath("/feedback/questions");
  return { ok: "Saved." };
}

export async function deleteQuestion(id: string) {
  const user = await requireOwner();
  await db.feedbackQuestion.deleteMany({ where: { id, settingId: user.settingId } });
  revalidatePath("/feedback/questions");
}

export async function moveQuestion(id: string, dir: -1 | 1) {
  const user = await requireOwner();
  const qs = await db.feedbackQuestion.findMany({ where: { settingId: user.settingId }, orderBy: { sortOrder: "asc" } });
  const i = qs.findIndex((q) => q.id === id), j = i + dir;
  if (i < 0 || j < 0 || j >= qs.length) return;
  [qs[i], qs[j]] = [qs[j], qs[i]];
  await db.$transaction(qs.map((q, k) => db.feedbackQuestion.update({ where: { id: q.id }, data: { sortOrder: k } })));
  revalidatePath("/feedback/questions");
}

export async function addStarterQuestions() {
  const user = await requireOwner();
  if (await db.feedbackQuestion.count({ where: { settingId: user.settingId } })) return;
  await db.feedbackQuestion.createMany({
    data: STARTER_QUESTIONS.map((q, i) => ({ settingId: user.settingId, text: q.text, kind: q.kind, options: q.options ?? [], sortOrder: i })),
  });
  revalidatePath("/feedback/questions");
}
