import Link from "next/link";
import { addDays, formatDate, dayToDate, localDay, weekStart } from "@/lib/time";
import { PrintButton } from "./PrintButton";

/** Previous / this / next week links for a weekly page. */
export function WeekNav({ path, monday }: { path: string; monday: string }) {
  const friday = addDays(monday, 4);
  const thisWeek = weekStart(localDay());
  const sep = path.includes("?") ? "&" : "?";
  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      <Link className="btn-secondary" href={`${path}${sep}week=${addDays(monday, -7)}`}>← Last week</Link>
      <span className="inline-flex items-center rounded-xl bg-white px-4 py-2 text-sm font-semibold text-gray-800 ring-1 ring-gray-200">
        {formatDate(dayToDate(monday))} – {formatDate(dayToDate(friday))}
      </span>
      <Link className="btn-secondary" href={`${path}${sep}week=${addDays(monday, 7)}`}>Next week →</Link>
      {monday !== thisWeek && <Link className="btn-secondary" href={path}>This week</Link>}
      <PrintButton />
    </div>
  );
}
