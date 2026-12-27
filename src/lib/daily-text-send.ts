import "server-only";
import { db } from "@/lib/db";
import { formatTime, minutesBetween } from "@/lib/time";
import { buildDailyText, senderName, smsParts, ukMobile } from "@/lib/daily-text";
import { sendSms } from "@/lib/sms";
import { AMOUNT_LABEL } from "@/lib/diary";

/** Builds today's summary for a child from the diary, accidents and register. */
export async function dailyTextFor(settingId: string, childId: string, day: Date) {
  const child = await db.child.findFirst({
    where: { id: childId, settingId },
    include: {
      setting: { select: { name: true, phone: true, textSender: true, textAddon: true } },
      contacts: { where: { dailyText: true }, orderBy: { sortOrder: "asc" } },
      diaryMeals: { where: { day }, orderBy: { createdAt: "asc" } },
      diarySleeps: { where: { day }, orderBy: { startAt: "asc" } },
      diaryBottles: { where: { day }, orderBy: { at: "asc" } },
      diaryNotes: { where: { day } },
      attendance: { where: { day }, orderBy: { signInAt: "desc" }, take: 1 },
    },
  });
  if (!child) return null;
  // Accidents on this UK calendar day (searched a little wider, then matched exactly).
  const accidents = (await db.accident.findMany({
    where: { childId, settingId, occurredAt: { gte: new Date(day.getTime() - 12 * 3600_000), lt: new Date(day.getTime() + 36 * 3600_000) } },
    orderBy: { occurredAt: "asc" },
  })).filter((a) => sameLocalDay(a.occurredAt, day));
  const doses = await db.medicineDose.findMany({
    where: { childId, settingId, givenAt: { gte: new Date(day.getTime() - 12 * 3600_000), lt: new Date(day.getTime() + 36 * 3600_000) } },
    include: { permission: { select: { medicineName: true } } },
    orderBy: { givenAt: "asc" },
  });
  const last = child.attendance[0];
  const body = buildDailyText({
    childFirstName: child.firstName,
    settingName: child.setting.name,
    dayLabel: new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(day),
    settingPhone: child.setting.phone,
    bottles: child.diaryBottles.map((b) => ({ time: formatTime(b.at), ml: b.ml })),
    notes: child.diaryNotes[0]?.text ?? "",
    meals: child.diaryMeals.map((m) => ({ meal: m.meal, food: m.food, amount: AMOUNT_LABEL[m.amount].toLowerCase() })),
    sleeps: child.diarySleeps.map((s) => ({ start: formatTime(s.startAt), end: s.endAt ? formatTime(s.endAt) : null, minutes: s.endAt ? minutesBetween(s.startAt, s.endAt) : null })),
    medicines: doses.filter((m) => sameLocalDay(m.givenAt, day)).map((m) => ({ time: formatTime(m.givenAt), name: m.permission.medicineName, dose: m.dose })),
    accidents: accidents.map((a) => ({ time: formatTime(a.occurredAt), injury: a.injury, firstAid: a.firstAid })),
    signedOutAt: last?.signOutAt ? `${formatTime(last.signOutAt)}${last.collectedBy ? ` by ${last.collectedBy.replace(/\s*\(.*\)$/, "")}` : ""}` : "(time added at sign-out)",
  });
  return { child, body, sender: senderName(child.setting.textSender, child.setting.name) };
}

function sameLocalDay(at: Date, day: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(at) === day.toISOString().slice(0, 10);
}

/** Sends the summary to every contact who has agreed to get it, and logs each text. */
export async function sendDailyTexts(settingId: string, childId: string, day: Date) {
  const t = await dailyTextFor(settingId, childId, day);
  if (!t || !t.child.setting.textAddon) return;
  for (const c of t.child.contacts) {
    const to = ukMobile(c.phone);
    const base = { settingId, childId, day, toName: `${c.name} (${c.relationship})`, toNumber: c.phone, body: t.body };
    if (!to) {
      await db.dailyText.create({ data: { ...base, parts: 0, status: "NOT_SENT", error: "Not a UK mobile number." } });
      continue;
    }
    const r = await sendSms(t.sender, to, t.body);
    await db.dailyText.create({
      data: r.ok
        ? { ...base, parts: r.parts ?? smsParts(t.body), status: "SENT", providerRef: r.ref }
        : { ...base, parts: 0, status: r.notConfigured ? "NOT_SENT" : "FAILED", error: r.error },
    });
  }
}
