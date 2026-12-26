// Builds the daily summary text sent to parents. Pure, so it can be tested.

export type MealLine = { meal: string; food: string; amount: string };
export type SleepLine = { start: string; end: string | null; minutes: number | null };
export type AccidentLine = { time: string; injury: string; firstAid: string };
export type BottleLine = { time: string; ml: number };

export const MAX_TEXT_CHARS = 640; // the SMS provider's limit (4 parts)

/**
 * Keeps text in the basic SMS alphabet: a single emoji or curly quote makes every
 * part hold 70 characters instead of 160, which can double the cost.
 */
export function toSmsAlphabet(s: string) {
  return s
    .replace(/[\u2018\u2019\u201B\u2032]/g, "'")
    .replace(/[\u201C\u201D\u2033]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[\u00A0\t]/g, " ")
    .replace(/[^\n\r A-Za-z0-9@£$¥!"#%&'()*+,\-./:;<=>?_¡¿ÄÖÑÜ§äöñüàèéùìòÇØøÅåÆæßÉ]/g, "")
    .replace(/ {2,}/g, " ")
    .trim();
}

/** How many SMS parts (credits) a message uses. */
export function smsParts(body: string) {
  const gsm = toSmsAlphabet(body) === body.trim();
  const single = gsm ? 160 : 70, multi = gsm ? 153 : 67;
  return body.length <= single ? 1 : Math.ceil(body.length / multi);
}

/** A UK mobile as 447XXXXXXXXX, or null if it isn't one. */
export function ukMobile(phone: string) {
  const d = phone.replace(/[\s()-]/g, "");
  const m = d.match(/^(?:(?:\+44|0044|44)0?|0)(7\d{9})$/);
  return m ? `44${m[1]}` : null;
}

/** The name texts come from: 3–11 letters or digits, as the provider requires. */
export function senderName(chosen: string, settingName: string) {
  const clean = (v: string) => v.replace(/[^A-Za-z0-9]/g, "").slice(0, 11);
  const s = clean(chosen) || clean(settingName);
  return s.length >= 3 && /[A-Za-z]/.test(s) ? s : "Childminder";
}

export function durationText(mins: number) {
  const h = Math.floor(mins / 60), m = mins % 60;
  return h ? `${h}h${m ? ` ${m}m` : ""}` : `${m}m`;
}

const shorten = (s: string, n: number) => (s.length > n ? s.slice(0, n - 3).trimEnd() + "..." : s);

export function buildDailyText(d: {
  childFirstName: string; settingName: string; meals: MealLine[]; sleeps: SleepLine[];
  accidents: AccidentLine[]; signedOutAt: string; settingPhone?: string; bottles?: BottleLine[]; notes?: string;
}) {
  const lines = [`${d.childFirstName}'s day at ${d.settingName}`];
  lines.push(d.meals.length ? "Ate: " + d.meals.map((m) => `${shorten(m.food, 40)} (${m.amount})`).join(", ") : "Meals: none recorded");
  if (d.bottles?.length) lines.push("Bottles: " + d.bottles.map((b) => `${b.time} (${b.ml}ml)`).join(", "));
  lines.push(
    d.sleeps.length
      ? "Slept: " + d.sleeps.map((s) => (s.end ? `${s.start}-${s.end}${s.minutes != null ? ` (${durationText(s.minutes)})` : ""}` : `from ${s.start}`)).join(", ")
      : "Slept: no nap today",
  );
  for (const a of d.accidents) lines.push(`Accident ${a.time}: ${shorten(a.injury, 80)}. First aid: ${shorten(a.firstAid, 60)}.`);
  if (d.accidents.length) lines.push("Please sign the accident record.");
  if (d.notes?.trim()) lines.push(`Notes: ${d.notes.trim().replace(/\s+/g, " ")}`);
  lines.push(`Collected ${d.signedOutAt}.`);
  // Parents can't reply to the sender name, so end with the childminder's number.
  // It is always kept: if the text is too long, the summary is shortened instead.
  const phone = toSmsAlphabet(d.settingPhone ?? "");
  // Replies to the text don't reach the childminder, so say so.
  const ending = phone ? `\nQuestions? Call us on ${phone}. Please don't reply to this text.` : "\nPlease don't reply to this text.";
  let body = toSmsAlphabet(lines.join("\n"));
  const room = MAX_TEXT_CHARS - ending.length;
  if (body.length > room) body = body.slice(0, room - 3) + "...";
  return body + ending;
}
