import "server-only";
import { db } from "@/lib/db";
import { dayToDate } from "@/lib/time";

export type DayMenu = { breakfast: string; dinner: string; fruitVeg: string; snack: string; notes: string; changed: boolean };

/** 1 = Monday … 7 = Sunday, for a YYYY-MM-DD day. */
export const weekdayOf = (day: string) => ((dayToDate(day).getUTCDay() + 6) % 7) + 1;

const EMPTY = { breakfast: "", dinner: "", fruitVeg: "", snack: "" };

/**
 * The menu for each day: a change saved for that date if there is one,
 * otherwise the weekly menu for that weekday (Monday to Friday).
 */
export async function menusFor(settingId: string, days: string[]): Promise<Map<string, DayMenu>> {
  const [week, changes] = await Promise.all([
    db.menuWeekday.findMany({ where: { settingId } }),
    db.menuDay.findMany({ where: { settingId, day: { in: days.map(dayToDate) } } }),
  ]);
  const byWeekday = new Map(week.map((w) => [w.weekday, w]));
  const byDay = new Map(changes.map((c) => [c.day.toISOString().slice(0, 10), c]));
  return new Map(days.map((d): [string, DayMenu] => {
    const c = byDay.get(d);
    if (c) return [d, { breakfast: c.breakfast, dinner: c.dinner, fruitVeg: c.fruitVeg, snack: c.snack, notes: c.notes, changed: true }];
    const w = weekdayOf(d) <= 5 ? byWeekday.get(weekdayOf(d)) : undefined;
    return [d, { ...EMPTY, ...(w ? { breakfast: w.breakfast, dinner: w.dinner, fruitVeg: w.fruitVeg, snack: w.snack } : {}), notes: "", changed: false }];
  }));
}

export async function menuFor(settingId: string, day: string) {
  return (await menusFor(settingId, [day])).get(day)!;
}
