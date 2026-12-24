import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { dayToDate, formatShortDay, isValidDay, localDay, weekDays, weekStart } from "@/lib/time";
import { PageTitle } from "@/components/PageTitle";
import { WeekNav } from "@/components/WeekNav";
import { Avatar } from "@/components/Avatar";
import { MEALS } from "./meals";

export const dynamic = "force-dynamic";

export default async function MenuPage({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  const user = await requireUser();
  const w = (await searchParams).week;
  const monday = weekStart(isValidDay(w) ? w : localDay());
  const days = weekDays(monday);
  const [menu, children] = await Promise.all([
    db.menuDay.findMany({ where: { settingId: user.settingId, day: { gte: dayToDate(days[0]), lte: dayToDate(days[4]) } } }),
    db.child.findMany({
      where: { settingId: user.settingId, leftDate: null, OR: [{ allergies: { not: "" } }, { dietaryRequirements: { not: "" } }] },
      include: { photo: { select: { updatedAt: true } } },
      orderBy: [{ firstName: "asc" }],
    }),
  ]);
  const byDay = new Map(menu.map((m) => [m.day.toISOString().slice(0, 10), m]));
  const today = localDay();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle icon="🍎">Menu</PageTitle>
        <WeekNav path="/menu" monday={monday} />
      </div>

      <section className={`card ${children.length ? "border-rose-200" : ""}`}>
        <h2 className="mb-2 text-lg font-extrabold">⚠️ Allergies and dietary needs</h2>
        {children.length === 0 ? (
          <p className="text-sm text-gray-700">No allergies or dietary needs recorded for current children.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {children.map((c) => (
              <li key={c.id} className="flex items-start gap-2 text-sm">
                <Avatar size="sm" id={c.id} name={`${c.firstName} ${c.lastName}`} photo={c.photo} />
                <span>
                  <strong>{c.firstName} {c.lastName}</strong>
                  {c.allergies && <span className="block font-bold text-rose-800">Allergies: {c.allergies}</span>}
                  {c.dietaryRequirements && <span className="block">Diet: {c.dietaryRequirements}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-4 md:grid-cols-5">
        {days.map((d) => {
          const m = byDay.get(d);
          return (
            <section key={d} className={`card flex flex-col p-4 sm:p-4 ${d === today ? "border-violet-300" : ""}`}>
              <h2 className="mb-2 font-extrabold">{formatShortDay(d)}{d === today && <span className="pill ml-1 bg-violet-100 text-violet-800">Today</span>}</h2>
              <dl className="space-y-2 text-sm">
                {MEALS.map((meal) => (
                  <div key={meal.key}>
                    <dt className="text-xs font-extrabold uppercase tracking-wide text-gray-600">{meal.label}</dt>
                    <dd>{m?.[meal.key] || <span className="text-gray-400">—</span>}</dd>
                  </div>
                ))}
                {m?.notes && <div><dt className="text-xs font-extrabold uppercase tracking-wide text-gray-600">Notes</dt><dd>{m.notes}</dd></div>}
              </dl>
              <Link className="btn-secondary no-print mt-auto self-start pt-2" href={`/menu/${d}`}>{m ? "Edit" : "Plan"}<span className="sr-only"> menu for {formatShortDay(d)}</span></Link>
            </section>
          );
        })}
      </div>
    </div>
  );
}
