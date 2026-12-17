import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { dayToDate, formatShortDay, isValidDay, localDay, weekDays, weekStart } from "@/lib/time";
import { AREAS } from "@/lib/eyfs";
import { PageTitle } from "@/components/PageTitle";
import { WeekNav } from "@/components/WeekNav";
import { AreaChips } from "@/components/AreaChips";
import { deleteActivity } from "./actions";

export const dynamic = "force-dynamic";

export default async function PlannerPage({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  const user = await requireUser();
  const w = (await searchParams).week;
  const monday = weekStart(isValidDay(w) ? w : localDay());
  const days = weekDays(monday);
  const activities = await db.plannedActivity.findMany({
    where: { settingId: user.settingId, day: { gte: dayToDate(days[0]), lte: dayToDate(days[4]) } },
    orderBy: [{ day: "asc" }, { time: "asc" }, { createdAt: "asc" }],
  });
  const covered = new Set(activities.flatMap((a) => a.areas));
  const today = localDay();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle icon="🎨">Planner</PageTitle>
        <WeekNav path="/planner" monday={monday} />
      </div>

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
            <section key={d} className={`card flex flex-col p-4 sm:p-4 ${d === today ? "border-violet-300" : ""}`}>
              <h2 className="mb-2 font-extrabold">{formatShortDay(d)}{d === today && <span className="pill ml-1 bg-violet-100 text-violet-800">Today</span>}</h2>
              {list.length === 0 ? (
                <p className="text-sm text-gray-500">Nothing planned</p>
              ) : (
                <ul className="space-y-2">
                  {list.map((a) => (
                    <li key={a.id} className="rounded-2xl bg-amber-50 p-3 text-sm">
                      <p className="font-extrabold">{a.time && <span className="mr-1 text-violet-800">{a.time}</span>}{a.title}</p>
                      {a.details && <p className="mt-1 whitespace-pre-line">{a.details}</p>}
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
              <Link className="btn-secondary no-print mt-auto self-start pt-2" href={`/planner/new?day=${d}`}>+ Add<span className="sr-only"> activity on {formatShortDay(d)}</span></Link>
            </section>
          );
        })}
      </div>
    </div>
  );
}
