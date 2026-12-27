import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatShortDay, isValidDay, localDay, weekDays, weekStart } from "@/lib/time";
import { menusFor } from "@/lib/menu";
import { PageTitle } from "@/components/PageTitle";
import { WeekNav } from "@/components/WeekNav";
import { Avatar } from "@/components/Avatar";
import { MEALS } from "./meals";
import { saveWeeklyMenu } from "./actions";
import { WeeklyMenuForm } from "./WeeklyMenuForm";

export const dynamic = "force-dynamic";

export default async function MenuPage({ searchParams }: { searchParams: Promise<{ week?: string; edit?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const monday = weekStart(isValidDay(sp.week) ? sp.week : localDay());
  const days = weekDays(monday).slice(0, 5);
  const [menus, template, children] = await Promise.all([
    menusFor(user.settingId, days),
    db.menuWeekday.findMany({ where: { settingId: user.settingId } }),
    db.child.findMany({
      where: { settingId: user.settingId, leftDate: null, OR: [{ allergies: { not: "" } }, { dietaryRequirements: { not: "" } }] },
      include: { photo: { select: { updatedAt: true } } },
      orderBy: [{ firstName: "asc" }],
    }),
  ]);
  const today = localDay();
  const values = Object.fromEntries(template.map((t) => [t.weekday, { breakfast: t.breakfast, dinner: t.dinner, fruitVeg: t.fruitVeg, snack: t.snack }]));
  const editing = sp.edit === "1" || template.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle icon="🍎">Menu</PageTitle>
        <WeekNav path="/menu" monday={monday} />
      </div>

      {children.length > 0 && (
        <section className="card border-rose-200">
          <h2 className="mb-2 text-lg font-extrabold">⚠️ Allergies and dietary needs</h2>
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
        </section>
      )}

      <section aria-labelledby="week-h">
        <h2 id="week-h" className="mb-3 text-lg font-extrabold">This week&apos;s menu</h2>
        <div className="grid gap-4 md:grid-cols-5">
          {days.map((d) => {
            const m = menus.get(d)!;
            return (
              <section key={d} className={`card flex flex-col p-4 sm:p-4 ${d === today ? "border-violet-300" : ""}`} aria-label={formatShortDay(d)}>
                <h3 className="mb-2 flex flex-wrap items-center gap-1 font-extrabold">
                  {formatShortDay(d)}
                  {d === today && <span className="pill bg-violet-100 text-violet-800">Today</span>}
                  {m.changed && <span className="pill bg-amber-100 text-amber-900">Changed</span>}
                </h3>
                <dl className="space-y-2 text-sm">
                  {MEALS.map((meal) => (
                    <div key={meal.key}>
                      <dt className="text-xs font-extrabold uppercase tracking-wide text-gray-600">{meal.icon} {meal.label}</dt>
                      <dd className="break-words">{m[meal.key] || <span className="text-gray-400">—</span>}</dd>
                    </div>
                  ))}
                  {m.notes && <div><dt className="text-xs font-extrabold uppercase tracking-wide text-gray-600">Notes</dt><dd className="break-words">{m.notes}</dd></div>}
                </dl>
                <Link className="btn-secondary no-print mt-auto self-start" href={`/menu/${d}`}>Change this day<span className="sr-only"> ({formatShortDay(d)})</span></Link>
              </section>
            );
          })}
        </div>
      </section>

      <section className="card no-print" aria-labelledby="template-h">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="template-h" className="text-lg font-extrabold">🔁 Weekly menu</h2>
            <p className="text-sm text-gray-700">Set it once and it repeats every week. Use &quot;Change this day&quot; above for one-off changes.</p>
          </div>
          {!editing && <Link className="btn-primary" href={`/menu?week=${monday}&edit=1#template-h`}>Edit weekly menu</Link>}
        </div>
        {editing && <div className="mt-4"><WeeklyMenuForm action={saveWeeklyMenu} values={values} /></div>}
      </section>
    </div>
  );
}
