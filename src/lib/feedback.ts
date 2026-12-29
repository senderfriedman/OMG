/**
 * Parent feedback surveys: the parts with no database, so they can be tested.
 * Every survey asks the same overall rating, so ratings can be compared across settings;
 * everything else is the childminder's own questions.
 */
export type Kind = "RATING" | "YES_NO" | "CHOICE" | "SHORT" | "LONG";
export type Question = { id: string; text: string; kind: Kind; options: string[]; required: boolean };
export type Answers = Record<string, string | number>;

export const OVERALL_QUESTION = "Overall, how happy are you with your child's care?";
export const KIND_LABELS: Record<Kind, string> = {
  RATING: "Star rating (1 to 5)", YES_NO: "Yes or no", CHOICE: "Choose one option", SHORT: "Short answer", LONG: "Longer answer",
};
export const SURVEY_OPEN_DAYS = 21;
export const MAX_QUESTIONS = 20;

/** Suggestions a childminder starts from and can change or remove. */
export const STARTER_QUESTIONS: { text: string; kind: Kind; options?: string[] }[] = [
  { text: "How happy is your child to come here?", kind: "RATING" },
  { text: "How well do we keep you informed about your child's day?", kind: "RATING" },
  { text: "How would you rate the food and snacks?", kind: "RATING" },
  { text: "How do you feel about the activities and outings?", kind: "RATING" },
  { text: "Do you feel your child is safe and well looked after?", kind: "YES_NO" },
  { text: "How do you prefer to hear from us?", kind: "CHOICE", options: ["Text", "Email", "A chat at pick-up", "An app or diary"] },
  { text: "What does your child enjoy most here?", kind: "LONG" },
  { text: "Is there anything we could do better?", kind: "LONG" },
  { text: "Would you recommend us to other families?", kind: "YES_NO" },
];

const LIMIT = { SHORT: 200, LONG: 2000 } as const;

/** Reads and checks a parent's answers from the survey form. */
export function parseAnswers(questions: Question[], get: (name: string) => string): { error: string } | { overall: number; name: string; answers: Answers } {
  const overall = Number(get("overall"));
  if (!Number.isInteger(overall) || overall < 1 || overall > 5) return { error: "Please choose a star rating for the first question." };
  const answers: Answers = {};
  for (const [i, q] of questions.entries()) {
    const raw = get(`q_${q.id}`).trim();
    const label = `question ${i + 2}`;
    if (!raw) {
      if (q.required) return { error: `Please answer ${label}: “${q.text}”` };
      continue;
    }
    if (q.kind === "RATING") {
      const n = Number(raw);
      if (!Number.isInteger(n) || n < 1 || n > 5) return { error: `Please choose 1 to 5 stars for ${label}.` };
      answers[q.id] = n;
    } else if (q.kind === "YES_NO") {
      if (raw !== "Yes" && raw !== "No") return { error: `Please answer yes or no for ${label}.` };
      answers[q.id] = raw;
    } else if (q.kind === "CHOICE") {
      if (!q.options.includes(raw)) return { error: `Please choose one of the options for ${label}.` };
      answers[q.id] = raw;
    } else {
      answers[q.id] = raw.slice(0, LIMIT[q.kind]);
    }
  }
  return { overall, name: get("name").trim().slice(0, 80), answers };
}

export type Summary =
  | { kind: "RATING"; count: number; average: number | null; spread: number[] }
  | { kind: "YES_NO" | "CHOICE"; count: number; tallies: { option: string; count: number }[] }
  | { kind: "SHORT" | "LONG"; count: number; texts: { text: string; name: string }[] };

const average = (ns: number[]) => (ns.length ? Math.round((ns.reduce((a, b) => a + b, 0) / ns.length) * 10) / 10 : null);

/** Totals for one question across responses. */
export function summarise(q: Question, responses: { answers: Answers; name: string }[]): Summary {
  const given = responses.filter((r) => r.answers[q.id] !== undefined && r.answers[q.id] !== "");
  if (q.kind === "RATING") {
    const ns = given.map((r) => Number(r.answers[q.id]));
    return { kind: "RATING", count: ns.length, average: average(ns), spread: [1, 2, 3, 4, 5].map((s) => ns.filter((n) => n === s).length) };
  }
  if (q.kind === "YES_NO" || q.kind === "CHOICE") {
    const options = q.kind === "YES_NO" ? ["Yes", "No"] : q.options;
    return { kind: q.kind, count: given.length, tallies: options.map((option) => ({ option, count: given.filter((r) => r.answers[q.id] === option).length })) };
  }
  return { kind: q.kind, count: given.length, texts: given.map((r) => ({ text: String(r.answers[q.id]), name: r.name })) };
}

export const overallSummary = (overalls: number[]) => ({ count: overalls.length, average: average(overalls), spread: [1, 2, 3, 4, 5].map((s) => overalls.filter((n) => n === s).length) });

const addDays = (d: string, n: number) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
export const TERM_SEND_AFTER_DAYS = 28;

/**
 * Whether a scheduled survey is due today, and its key (so it's only ever sent once).
 * Termly: 4 weeks after each term starts (sent within the following 4 weeks).
 * Yearly: on the chosen date (sent within the following 2 weeks).
 */
export function dueSchedule(schedule: "MANUAL" | "TERMLY" | "YEARLY", yearlyOn: string, terms: { name: string; start: string }[], today: string): string | null {
  if (schedule === "TERMLY") {
    for (const t of terms) {
      const from = addDays(t.start, TERM_SEND_AFTER_DAYS);
      if (today >= from && today < addDays(from, 28)) return `TERM:${t.name}`;
    }
    return null;
  }
  if (schedule === "YEARLY" && /^\d{2}-\d{2}$/.test(yearlyOn)) {
    for (const year of [Number(today.slice(0, 4)), Number(today.slice(0, 4)) - 1]) {
      const on = `${year}-${yearlyOn}`;
      if (today >= on && today < addDays(on, 14)) return `YEAR:${year}`;
    }
  }
  return null;
}

/** Turns the editor's options box (one per line) into a clean list. */
export const parseOptions = (raw: string) => [...new Set(raw.split(/\r?\n|,/).map((o) => o.trim()).filter(Boolean))].slice(0, 10).map((o) => o.slice(0, 60));
