// All dates are shown and grouped in UK local time (Europe/London),
// and stored in the database as UTC instants.
export const TZ = "Europe/London";

function parts(date: Date) {
  const p = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (t: string) => Number(p.find((x) => x.type === t)?.value);
  return { y: get("year"), m: get("month"), d: get("day"), h: get("hour"), min: get("minute"), s: get("second") };
}

/** Local calendar day as YYYY-MM-DD. */
export function localDay(date: Date = new Date()): string {
  const { y, m, d } = parts(date);
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** A YYYY-MM-DD string as the Date Prisma expects for a @db.Date column. */
export function dayToDate(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

export function isValidDay(day: string | undefined | null): day is string {
  return !!day && /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(dayToDate(day).getTime());
}

/** Convert a local day + HH:mm (UK time) to a UTC instant. */
export function localDateTime(day: string, time: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  const [h, min] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, h, min);
  const p = parts(new Date(guess));
  const offset = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min) - guess;
  return new Date(guess - offset);
}

export function formatTime(date: Date | null | undefined): string {
  if (!date) return "";
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date);
}

export function formatDay(day: Date | string): string {
  const d = typeof day === "string" ? dayToDate(day) : day;
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
}

export function formatDate(day: Date | null | undefined): string {
  if (!day) return "";
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "2-digit", month: "2-digit", year: "numeric" }).format(day);
}

/** Minutes between two instants, rounded down. */
export function minutesBetween(a: Date, b: Date): number {
  return Math.max(0, Math.floor((b.getTime() - a.getTime()) / 60000));
}

export function formatDuration(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

/** Parse a datetime-local value (YYYY-MM-DDTHH:mm, UK time) to a UTC instant. */
export function parseLocalInput(value: string): Date | null {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(value.trim());
  if (!m || !isValidDay(m[1])) return null;
  return localDateTime(m[1], m[2]);
}

/** Current UK time as a datetime-local value. */
export function nowLocalInput(): string {
  return `${localDay()}T${formatTime(new Date())}`;
}

export function formatDateTime(date: Date | null | undefined): string {
  if (!date) return "";
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date);
}

/** Add days to a YYYY-MM-DD string. */
export function addDays(day: string, n: number): string {
  const d = dayToDate(day);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Monday of the week containing the given day. */
export function weekStart(day: string): string {
  const dow = dayToDate(day).getUTCDay(); // 0 = Sunday
  return addDays(day, dow === 0 ? -6 : 1 - dow);
}

/** Monday–Friday of the week containing the given day. */
export function weekDays(day: string): string[] {
  const mon = weekStart(day);
  return [0, 1, 2, 3, 4].map((i) => addDays(mon, i));
}

export function formatShortDay(day: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "short" }).format(dayToDate(day));
}

/** A time typed today as HH:MM (blank = now), refusing times in the future. */
export function resolveTime(raw: FormDataEntryValue | null): Date | { error: string } {
  const value = String(raw ?? "").trim();
  if (!value) return new Date();
  if (!/^\d{2}:\d{2}$/.test(value)) return { error: "Enter the time as HH:MM." };
  const at = localDateTime(localDay(), value);
  if (at.getTime() > Date.now() + 60_000) return { error: "The time cannot be in the future." };
  return at;
}

/** The first day (YYYY-MM-01) of the month containing the given day. */
export const monthStart = (day: string) => `${day.slice(0, 7)}-01`;

/** The same day of the month n months later, clamped to the month's first day. */
export function addMonths(day: string, n: number): string {
  const d = dayToDate(monthStart(day));
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
}

/** The Mondays of every week that has a weekday in the given month. */
export function monthWeeks(day: string): string[] {
  const first = monthStart(day);
  const month = first.slice(0, 7);
  const weeks: string[] = [];
  for (let mon = weekStart(first); ; mon = addDays(mon, 7)) {
    if (weekDays(mon).every((d) => d.slice(0, 7) > month)) break;
    if (weekDays(mon).some((d) => d.slice(0, 7) === month)) weeks.push(mon);
  }
  return weeks;
}

export function formatMonth(day: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long", year: "numeric" }).format(dayToDate(day));
}
