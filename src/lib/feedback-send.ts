import "server-only";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { hashToken } from "@/lib/auth";
import { localDay, formatDate } from "@/lib/time";
import { emailConfigured, escapeHtml, sendEmail } from "@/lib/email";
import { SURVEY_OPEN_DAYS, dueSchedule, type Question } from "@/lib/feedback";
import { fieldSlugs, smartsuiteConfigured, updateRecord } from "@/lib/smartsuite";
import { TABLES } from "@/lib/smartsuite-map";
import type { Prisma } from "@prisma/client";

/** The app's own address, for links in emails (Render sets RENDER_EXTERNAL_URL). */
export function appUrl(fallback?: string) {
  return (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || fallback || "http://localhost:3000").replace(/\/$/, "");
}

/** Email addresses of parents and carers of children who haven't left. One survey per address. */
export async function surveyRecipients(settingId: string) {
  const today = new Date(`${localDay()}T00:00:00Z`);
  const contacts = await db.contact.findMany({
    where: { isParentCarer: true, email: { not: "" }, child: { settingId, OR: [{ leftDate: null }, { leftDate: { gte: today } }] } },
    select: { email: true, name: true },
  });
  const byEmail = new Map<string, string>();
  for (const c of contacts) {
    const email = c.email.trim().toLowerCase();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !byEmail.has(email)) byEmail.set(email, c.name);
  }
  return [...byEmail.entries()].map(([email, name]) => ({ email, name }));
}

type EmailParts = { settingName: string; intro: string; link: string; closes: string; phone: string; replyTo: string };

function emailHtml(o: EmailParts) {
  const intro = o.intro ? `<p style="margin:0 0 16px">${escapeHtml(o.intro).replace(/\n/g, "<br>")}</p>` : "";
  const contact = o.replyTo ? "To get in touch, just reply to this email." : o.phone ? `To get in touch, call ${escapeHtml(o.phone)}.` : "";
  return `<!DOCTYPE html><html><body style="margin:0;background:#fffaf2;font-family:Arial,Helvetica,sans-serif;color:#1f2937">
<div style="max-width:560px;margin:0 auto;padding:24px">
<div style="background:#ffffff;border:1px solid #f1e6d6;border-radius:20px;padding:28px">
<h1 style="margin:0 0 16px;font-size:22px">${escapeHtml(o.settingName)} would love your feedback</h1>
${intro}
<p style="margin:0 0 16px">It takes about 2 minutes. You can add your name or stay anonymous.</p>
<p style="margin:24px 0"><a href="${escapeHtml(o.link)}" style="display:inline-block;background:#6d28d9;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px">Give feedback</a></p>
<p style="margin:0 0 8px;font-size:14px;color:#4b5563">The survey is open until ${escapeHtml(o.closes)}. This link is just for you, so please don't forward it.</p>
${contact ? `<p style="margin:0;font-size:14px;color:#4b5563">${contact}</p>` : ""}
</div>
<p style="font-size:12px;color:#6b7280;text-align:center">If the button doesn't work, copy this link into your browser:<br>${escapeHtml(o.link)}</p>
</div></body></html>`;
}

function emailText(o: EmailParts) {
  return [
    `${o.settingName} would love your feedback`, "", o.intro, o.intro ? "" : null,
    "It takes about 2 minutes. You can add your name or stay anonymous.", "",
    `Give feedback: ${o.link}`, "",
    `The survey is open until ${o.closes}. This link is just for you, so please don't forward it.`,
    o.replyTo ? "To get in touch, just reply to this email." : o.phone ? `To get in touch, call ${o.phone}.` : null,
  ].filter((l) => l !== null).join("\n");
}

export type SendResult = { roundId: string; sent: number; failed: number; firstError?: string };

async function sendInvites(roundId: string, base: string): Promise<SendResult> {
  const round = await db.feedbackRound.findUniqueOrThrow({ where: { id: roundId }, include: { setting: true, invites: { where: { status: { not: "SENT" }, used: false } } } });
  const result: SendResult = { roundId, sent: 0, failed: 0 };
  for (const inv of round.invites) {
    // A fresh token each time: only its hash is stored, so the email is the only copy.
    const token = randomBytes(24).toString("base64url");
    await db.feedbackInvite.update({ where: { id: inv.id }, data: { tokenHash: hashToken(token) } });
    const parts: EmailParts = {
      settingName: round.setting.name, intro: round.intro, link: `${base}/survey/${token}`, closes: formatDate(round.closesAt),
      phone: round.setting.phone, replyTo: round.setting.email,
    };
    const r = await sendEmail({
      to: inv.email, fromName: round.setting.name, replyTo: round.setting.email || undefined,
      subject: `${round.setting.name} would love your feedback`, html: emailHtml(parts), text: emailText(parts),
    });
    await db.feedbackInvite.update({ where: { id: inv.id }, data: r.ok ? { status: "SENT", error: "" } : { status: "FAILED", error: r.error.slice(0, 300) } });
    if (r.ok) result.sent++;
    else { result.failed++; result.firstError ??= r.error; if (r.notConfigured) break; }
  }
  return result;
}

/** Sends the survey to every parent now. Returns null if this scheduled survey was already sent. */
export async function sendSurvey(o: { settingId: string; sentByName: string; scheduleKey?: string; baseUrl?: string }): Promise<SendResult | { error: string } | null> {
  if (!emailConfigured()) return { error: "Email isn't set up yet. Please contact OMG." };
  const setting = await db.setting.findUniqueOrThrow({ where: { id: o.settingId }, include: { feedbackQuestions: { orderBy: { sortOrder: "asc" } } } });
  const recipients = await surveyRecipients(o.settingId);
  if (recipients.length === 0) return { error: "No parent or carer has an email address yet. Add them on each child's profile." };
  const questions: Question[] = setting.feedbackQuestions.map((q) => ({ id: q.id, text: q.text, kind: q.kind, options: q.options, required: q.required }));
  let roundId: string;
  try {
    const round = await db.feedbackRound.create({
      data: {
        settingId: o.settingId, sentByName: o.sentByName, scheduleKey: o.scheduleKey ?? null, intro: setting.feedbackIntro,
        closesAt: new Date(Date.now() + SURVEY_OPEN_DAYS * 86_400_000), questions: questions as unknown as Prisma.InputJsonValue,
        invites: { create: recipients.map((r) => ({ email: r.email, tokenHash: `pending-${randomBytes(16).toString("hex")}` })) },
      },
    });
    roundId = round.id;
  } catch (e) {
    if (o.scheduleKey && (e as { code?: string }).code === "P2002") return null; // already sent
    throw e;
  }
  return sendInvites(roundId, appUrl(o.baseUrl));
}

/** Tries the emails that failed again. */
export async function resendFailed(roundId: string, baseUrl?: string) {
  return sendInvites(roundId, appUrl(baseUrl));
}

/** Sends any termly or yearly surveys that are due. Run by the app's timer. */
export async function runFeedbackSchedules() {
  if (!emailConfigured()) return;
  // Only send during the day (UK time), so parents don't get it at night.
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", hour12: false }).format(new Date()));
  if (hour < 9 || hour >= 18) return;
  const today = localDay();
  const [settings, terms] = await Promise.all([
    db.setting.findMany({ where: { active: true, feedbackSchedule: { not: "MANUAL" } }, select: { id: true, feedbackSchedule: true, feedbackYearlyOn: true } }),
    db.term.findMany(),
  ]);
  const termList = terms.map((t) => ({ name: t.name, start: t.startDate.toISOString().slice(0, 10) }));
  for (const s of settings) {
    const key = dueSchedule(s.feedbackSchedule, s.feedbackYearlyOn, termList, today);
    if (!key) continue;
    if (await db.feedbackRound.findFirst({ where: { settingId: s.id, scheduleKey: key }, select: { id: true } })) continue;
    try {
      await sendSurvey({ settingId: s.id, sentByName: "", scheduleKey: key });
    } catch (e) {
      console.error("Scheduled feedback survey failed:", e instanceof Error ? e.message : e);
    }
  }
}

/** A setting's overall rating from parents over the last 12 months. */
export async function settingRating(settingId: string) {
  const since = new Date(Date.now() - 365 * 86_400_000);
  const agg = await db.feedbackResponse.aggregate({ where: { settingId, submittedOn: { gte: since } }, _avg: { overall: true }, _count: true });
  return { average: agg._avg.overall === null ? null : Math.round(agg._avg.overall * 10) / 10, count: agg._count };
}

export const RATING_FIELD = "Parent Feedback Rating";
export const COUNT_FIELD = "Parent Feedback Responses";

/**
 * Copies each linked client's rating to SmartSuite's Clients & Settings, into two number fields
 * OMG adds there: "Parent Feedback Rating" and "Parent Feedback Responses". Only changes are sent.
 */
export async function pushRatingsToSmartSuite(onlySettingId?: string): Promise<string | null> {
  if (!smartsuiteConfigured()) return null;
  const settings = await db.setting.findMany({ where: { smartsuiteId: { not: null }, ...(onlySettingId ? { id: onlySettingId } : {}) }, select: { id: true, smartsuiteId: true, feedbackPushed: true } });
  const todo: { id: string; ssId: string; value: string; rating: { average: number | null; count: number } }[] = [];
  for (const s of settings) {
    const rating = await settingRating(s.id);
    const value = `${rating.average ?? ""}|${rating.count}`;
    if (value !== s.feedbackPushed) todo.push({ id: s.id, ssId: s.smartsuiteId!, value, rating });
  }
  if (todo.length === 0) return null;
  const slugs = await fieldSlugs(TABLES.clients);
  const ratingSlug = slugs.get(RATING_FIELD.toLowerCase()), countSlug = slugs.get(COUNT_FIELD.toLowerCase());
  if (!ratingSlug || !countSlug) return `Add two number fields to Clients & Settings in SmartSuite: “${RATING_FIELD}” and “${COUNT_FIELD}”.`;
  for (const t of todo) {
    await updateRecord(TABLES.clients, t.ssId, { [ratingSlug]: t.rating.average, [countSlug]: t.rating.count });
    await db.setting.update({ where: { id: t.id }, data: { feedbackPushed: t.value } });
  }
  return null;
}
