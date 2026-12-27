import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { addDays, addMonths, dayToDate, formatMonth, formatShortDay, isValidDay, localDay, monthStart, monthWeeks, weekDays, weekStart } from "@/lib/time";
import { AREAS } from "@/lib/eyfs";
import { PageTitle } from "@/components/PageTitle";
import { WeekNav } from "@/components/WeekNav";
import { AreaChips } from "@/components/AreaChips";
import { PrintButton } from "@/components/PrintButton";
import { deleteActivity, saveWeekTheme } from "./actions";
import { ThemeForm } from "./ThemeForm";
import { SESSIONS } from "@/lib/sessions";

export const dynamic = "force-dynamic";

const dayNum = (d: string) => Number(d.slice(8));

export default async function PlannerPage({ searchParams }: { searchParams: Promise<{ week?: string; month?: string; view?: string }> }) {
  const sp = await searchParams;
  return sp.view === "week" ? <WeekView week={sp.week} /> : <MonthView month={sp.month} />;
}

function ViewSwitch({ view, day }: { view: "month" | "week"; day: string }) {
  const base = "rounded-lg px-4 py-1.5 text-sm font-semibold";
  return (
    <nav aria-label="Planner view" className="no-print inline-flex rounded-xl bg-gray-100 p-1">
      <Link href={`/planner?month=${monthStart(day)}`} aria-current={view === "month" ? "page" : undefined} className={`${base} ${view === "month" ? "bg-white text-gray-900 shadow-sm" : "text-gray-600"}`}>Month</Link>
      <Link href={`/planner?view=week&week=${weekStart(day)}`} aria-current={view === "week" ? "page" : undefined} className={`${base} ${view === "week" ? "bg-white text-gray-900 shadow-sm" : "text-gray-600"}`}>Week</Link>
    </nav>
  );
}

async function MonthView({ month }: { month?: string }) {
  const user = await requireUser();
  const today = localDay();
  const first = monthStart(isValidDay(month) ? month : today);
  const weeks = monthWeeks(first);
  const lastDay = addDays(weeks[weeks.length - 1], 4);
  const [activities, themes] = await Promise.all([
    db.plannedActivity.findMany({
      where: { settingId: user.settingId, day: { gte: dayToDate(weeks[0]), lte: dayToDate(lastDay) } },
      orderBy: [{ day: "asc" }, { session: "asc" }, { time: "asc" }, { createdAt: "asc" }],
      select: { id: true, day: true, session: true, time: true, title: true },
    }),
    db.weekTheme.findMany({ where: { settingId: user.settingId, weekStart: { in: weeks.map(dayToDate) } } }),
  ]);
  const themeBy = new Map(themes.map((t) => [t.weekStart.toISOString().slice(0, 10), t]));
  const byDay = new Map<string, typeof activities>();
  for (const a of activities) {
    const k = a.day.toISOString().slice(0, 10);
    byDay.set(k, [...(byDay.get(k) ?? []), a]);
  }
  const ym = first.slice(0, 7);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle icon="🗓️">Planner</PageTitle>
        <ViewSwitch view="month" day={first} />
      </div>
      <div className="no-print flex flex-wrap items-center gap-2">
        <Link className="btn-secondary" href={`/planner?month=${addMonths(first, -1)}`}>← <span className="sr-only">Previous month</span><span aria-hidden="true">Prev</span></Link>
        <h2 className="inline-flex items-center rounded-xl bg-white px-4 py-2 text-sm font-semibold text-gray-800 ring-1 ring-gray-200">{formatMonth(first)}</h2>
        <Link className="btn-secondary" href={`/planner?month=${addMonths(first, 1)}`}><span className="sr-only">Next month</span><span aria-hidden="true">Next</span> →</Link>
        {ym !== today.slice(0, 7) && <Link className="btn-secondary" href="/planner">This month</Link>}
        <PrintButton />
      </div>
      <h2 className="print-only text-xl font-extrabold">{formatMonth(first)}</h2>
      <p className="text-sm text-gray-600">{SESSIONS.map((x) => <span key={x.key} className="me-4"><span aria-hidden="true">{x.icon}</span> {x.label}</span>)}</p>

      <div className="space-y-3">
        {weeks.map((mon) => {
          const t = themeBy.get(mon);
          return (
            <section key={mon} aria-label={`Week of ${formatShortDay(mon)}`} className="card overflow-hidden p-0 sm:p-0">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-gray-100 bg-gray-50 px-4 py-2">
                <p className="min-w-0 text-sm">
                  <span className="font-extrabold text-gray-600">Week of {formatShortDay(mon).replace(/^\w+ /, "")}</span>
                  {t ? <span className="ml-2 font-extrabold text-violet-900">🌟 {t.theme}</span> : <span className="ml-2 text-gray-500">No theme yet</span>}
                </p>
                <Link className="no-print text-sm font-bold text-violet-800 underline" href={`/planner?view=week&week=${mon}`}>{t ? "Open week" : "Set theme and plan"}<span className="sr-only"> for week of {formatShortDay(mon)}</span></Link>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-5">
                {weekDays(mon).map((d) => {
                  const list = byDay.get(d) ?? [];
                  const outside = d.slice(0, 7) !== ym;
                  return (
                    <li key={d} className={`min-h-24 min-w-0 border-gray-100 p-2 sm:border-l-2 sm:first:border-l-0 ${outside ? "bg-gray-50 text-gray-400" : ""} ${d === today ? "bg-violet-50" : ""}`}>
                      <div className="flex items-center justify-between">
                        <span className={`text-sm font-extrabold ${d === today ? "rounded-full bg-violet-700 px-2 text-white" : ""}`}>
                          <span className="sm:hidden">{formatShortDay(d)}</span><span className="hidden sm:inline">{dayNum(d)}</span>
                        </span>
                        {!outside && <Link className="no-print rounded-full px-2 text-lg font-extrabold leading-none text-violet-700 hover:bg-violet-100" href={`/planner/new?day=${d}`} aria-label={`Add activity on ${formatShortDay(d)}`}>+</Link>}
                      </div>
                      {list.length > 0 && (
                        <ul className="mt-1 space-y-1">
                          {list.slice(0, 4).map((a) => {
                            const x = SESSIONS.find((y) => y.key === a.session)!;
                            return (
                              <li key={a.id}><Link href={`/planner/${a.id}`} className={`block truncate rounded-lg px-2 py-0.5 text-xs font-bold hover:brightness-95 ${a.session === "MORNING" ? "bg-amber-100 text-amber-950" : "bg-sky-100 text-sky-950"}`}>
                                <span aria-hidden="true">{x.icon} </span><span className="sr-only">{x.label}: </span>{a.time && `${a.time} `}{a.title}
                              </Link></li>
                            );
                          })}
                          {list.length > 4 && <li><Link href={`/planner?view=week&week=${mon}`} className="text-xs font-bold text-violet-800 underline">+{list.length - 4} more</Link></li>}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

async function WeekView({ week }: { week?: string }) {
  const user = await requireUser();
  const monday = weekStart(isValidDay(week) ? week : localDay());
  const days = weekDays(monday);
  const [activities, theme] = await Promise.all([
    db.plannedActivity.findMany({
      where: { settingId: user.settingId, day: { gte: dayToDate(days[0]), lte: dayToDate(days[4]) } },
      orderBy: [{ day: "asc" }, { session: "asc" }, { time: "asc" }, { createdAt: "asc" }],
    }),
    db.weekTheme.findUnique({ where: { settingId_weekStart: { settingId: user.settingId, weekStart: dayToDate(monday) } } }),
  ]);
  const covered = new Set(activities.flatMap((a) => a.areas));
  const today = localDay();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle icon="🗓️">Planner</PageTitle>
        <ViewSwitch view="week" day={monday} />
      </div>
      <WeekNav path="/planner?view=week" monday={monday} />

      <section className="card border-violet-200" aria-labelledby="theme-h">
        <h2 id="theme-h" className="text-lg font-extrabold">🌟 Theme for this week{theme && <span className="print-only">: {theme.theme}</span>}</h2>
        {theme?.notes && <p className="print-only text-sm">{theme.notes}</p>}
        <div className="no-print mt-3"><ThemeForm key={monday} action={saveWeekTheme.bind(null, monday)} theme={theme?.theme ?? ""} notes={theme?.notes ?? ""} /></div>
      </section>

      <section className="card">
        <h2 className="mb-2 text-lg font-extrabold">Areas of learning this week</h2>
        <div className="flex flex-wrap gap-1">
          {AREAS.map((a) => (
            <span key={a.key} title={a.label} className={`pill ${covered.has(a.key) ? a.chip : "bg-gray-100 text-gray-500 line-through"}`}>
              {a.short}<span className="sr-only">{covered.has(a.key) ? " — planned" : " — not planned"}</span>
            </span>
          ))}
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-5">
        {days.map((d) => {
          const list = activities.filter((a) => a.day.toISOString().slice(0, 10) === d);
          return (
            <section key={d} className={`card flex min-w-0 flex-col p-4 sm:p-4 ${d === today ? "border-violet-300" : ""}`}>
              <h2 className="mb-2 font-extrabold">{formatShortDay(d)}{d === today && <span className="pill ml-1 bg-violet-100 text-violet-800">Today</span>}</h2>
              <div className="flex flex-col gap-3">
                {SESSIONS.map((x) => {
                  const part = list.filter((a) => a.session === x.key);
                  return (
                    <div key={x.key} className={`flex flex-col rounded-2xl p-2 ${x.key === "MORNING" ? "bg-amber-50" : "bg-sky-50"}`}>
                      <h3 className="mb-1 text-sm font-extrabold text-gray-700"><span aria-hidden="true">{x.icon}</span> {x.label}</h3>
                      {part.length === 0 ? (
                        <p className="text-sm text-gray-500">Nothing planned</p>
                      ) : (
                        <ul className="space-y-2">
                          {part.map((a) => (
                            <li key={a.id} className="rounded-xl border border-gray-100 bg-white p-3 text-sm">
                              <p className="break-words font-extrabold">{a.time && <span className="mr-1 text-violet-800">{a.time}</span>}{a.title}</p>
                              {a.details && <p className="mt-1 whitespace-pre-line break-words">{a.details}</p>}
                              <div className="mt-1"><AreaChips areas={a.areas} /></div>
                              <div className="no-print mt-2 flex gap-3">
                                <Link className="text-violet-800 underline" href={`/planner/${a.id}`}>Edit<span className="sr-only"> {a.title}</span></Link>
                                <form action={deleteActivity.bind(null, a.id)}>
                                  <button className="text-rose-700 underline" type="submit">Delete<span className="sr-only"> {a.title}</span></button>
                                </form>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                      <Link className="no-print mt-2 self-start text-sm font-bold text-violet-800 underline" href={`/planner/new?day=${d}&session=${x.key}`}>+ Add<span className="sr-only"> {x.label.toLowerCase()} activity on {formatShortDay(d)}</span></Link>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
