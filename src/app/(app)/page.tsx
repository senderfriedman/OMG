import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { addDays, dayToDate, formatDay, formatShortDay, formatTime, localDay, weekStart } from "@/lib/time";
import { menuFor, weekdayOf } from "@/lib/menu";
import { Avatar } from "@/components/Avatar";
import { AreaChips } from "@/components/AreaChips";
import { MEALS } from "./menu/meals";

export const dynamic = "force-dynamic";

function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "numeric", hourCycle: "h23" }).format(new Date()));
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function Tile({ href, label, value, note, tone }: { href: string; label: string; value: string | number; note?: string; tone: string }) {
  return (
    <Link href={href} className={`card flex min-w-0 flex-col gap-1 p-4 transition hover:-translate-y-0.5 sm:p-4 ${tone}`}>
      <span className="text-sm font-extrabold text-gray-700">{label}</span>
      <span className="text-3xl font-black">{value}</span>
      {note && <span className="text-xs font-bold text-gray-600">{note}</span>}
    </Link>
  );
}

/** Home page: today at a glance – who's here, what's planned, what's on the menu and what needs doing. */
export default async function DashboardPage() {
  const user = await requireUser();
  const today = localDay();
  const day = dayToDate(today);
  // At the weekend, the plan and menu show the coming Monday.
  const weekend = weekdayOf(today) > 5;
  const planDay = weekend ? addDays(weekStart(today), 7) : today;
  const planLabel = weekend ? formatShortDay(planDay).replace(/ \d.*$/, "") : "Today";
  const [children, attendance, activities, theme, menu, dosesToTell, accidentsToTell, riskDone, logo] = await Promise.all([
    db.child.findMany({
      where: { settingId: user.settingId, OR: [{ leftDate: null }, { leftDate: { gte: day } }], AND: [{ OR: [{ startDate: null }, { startDate: { lte: day } }] }] },
      select: { id: true, firstName: true, lastName: true, allergies: true, dietaryRequirements: true, photo: { select: { updatedAt: true } } },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    }),
    db.attendance.findMany({ where: { settingId: user.settingId, day }, orderBy: { signInAt: "asc" } }),
    db.plannedActivity.findMany({ where: { settingId: user.settingId, day: dayToDate(planDay) }, orderBy: [{ time: "asc" }, { createdAt: "asc" }] }),
    db.weekTheme.findUnique({ where: { settingId_weekStart: { settingId: user.settingId, weekStart: dayToDate(weekStart(planDay)) } } }),
    menuFor(user.settingId, planDay),
    db.medicineDose.count({ where: { settingId: user.settingId, parentInformedAt: null } }),
    db.accident.count({ where: { settingId: user.settingId, parentInformedAt: null } }),
    db.riskAssessment.count({ where: { settingId: user.settingId, day } }),
    user.role === "OWNER" ? db.settingLogo.count({ where: { settingId: user.settingId } }) : 1,
  ]);

  const openBy = new Map(attendance.filter((a) => !a.signOutAt).map((a) => [a.childId, a]));
  const here = children.filter((c) => openBy.has(c.id));
  const attendedIds = new Set(attendance.map((a) => a.childId));
  const gone = children.filter((c) => attendedIds.has(c.id) && !openBy.has(c.id));
  const notIn = children.filter((c) => !attendedIds.has(c.id));
  const dietary = children.filter((c) => (c.allergies || c.dietaryRequirements) && attendedIds.has(c.id));
  const hasMenu = MEALS.some((m) => menu[m.key]);
  const todo = (riskDone === 0 ? 1 : 0) + (dosesToTell > 0 ? 1 : 0) + (accidentsToTell > 0 ? 1 : 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-bold text-gray-600">{formatDay(today)}</p>
          <h1 className="text-2xl font-extrabold sm:text-3xl">{greeting()}, {user.name.split(" ")[0]}! 👋</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link className="btn-primary" href="/register">📋 Open the register</Link>
          <Link className="btn-secondary" href="/accidents/new">🩹 Record an accident</Link>
          <Link className="btn-secondary" href="/medicines">💊 Medicines</Link>
        </div>
      </div>

      {logo === 0 && (
        <section className="card flex flex-wrap items-center justify-between gap-3 border-violet-200 bg-violet-50 text-sm">
          <p><strong>🎨 Make OMG yours:</strong> add your setting&apos;s logo and we&apos;ll match the colours to it.</p>
          <Link className="btn-primary min-h-9 px-4" href="/setting#logo-h">Add your logo</Link>
        </section>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile href="/register" label="Here now" value={here.length} note={`${attendedIds.size} attended today`} tone="border-lime-200" />
        <Tile href="/register" label="Not in yet" value={notIn.length} note={`of ${children.length} on roll`} tone="border-sky-200" />
        <Tile href="/risk" label="Risk check" value={riskDone ? "Done ✓" : "To do"} note={riskDone ? "Checked today" : "Takes a minute"} tone={riskDone ? "border-lime-200" : "border-amber-300 bg-amber-50"} />
        <Tile href={dosesToTell ? "/medicines" : "/accidents"} label="Parents to tell" value={dosesToTell + accidentsToTell} note={`${dosesToTell} medicine · ${accidentsToTell} accident`} tone={dosesToTell + accidentsToTell ? "border-amber-300 bg-amber-50" : "border-lime-200"} />
      </div>

      {todo > 0 && (
        <section className="card border-amber-300" aria-labelledby="todo-h">
          <h2 id="todo-h" className="mb-2 text-lg font-extrabold">✅ To do today</h2>
          <ul className="space-y-2 text-sm">
            {riskDone === 0 && <li className="flex flex-wrap items-center justify-between gap-2"><span>🦺 Today&apos;s risk check isn&apos;t done yet.</span><Link className="btn-secondary min-h-9 px-4" href="/risk">Do it now</Link></li>}
            {dosesToTell > 0 && <li className="flex flex-wrap items-center justify-between gap-2"><span>💊 Tell parents about {dosesToTell} medicine {dosesToTell === 1 ? "dose" : "doses"}.</span><Link className="btn-secondary min-h-9 px-4" href="/medicines">View</Link></li>}
            {accidentsToTell > 0 && <li className="flex flex-wrap items-center justify-between gap-2"><span>🩹 Tell parents about {accidentsToTell} {accidentsToTell === 1 ? "accident" : "accidents"}.</span><Link className="btn-secondary min-h-9 px-4" href="/accidents">View</Link></li>}
          </ul>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card min-w-0 lg:col-span-2" aria-labelledby="plan-h">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 id="plan-h" className="text-lg font-extrabold">🗓️ {planLabel}&apos;s plan</h2>
            <Link className="text-sm font-bold text-violet-800 underline" href={`/planner?view=week&week=${weekStart(planDay)}`}>Open planner</Link>
          </div>
          {theme && (
            <p className="mb-3 rounded-2xl bg-violet-50 px-4 py-2 text-sm"><strong>🌟 This week&apos;s theme:</strong> {theme.theme}{theme.notes && <span className="block text-gray-700">{theme.notes}</span>}</p>
          )}
          {activities.length === 0 ? (
            <p className="text-sm text-gray-600">Nothing planned yet. <Link className="font-bold text-violet-800 underline" href={`/planner/new?day=${planDay}`}>Plan an activity</Link></p>
          ) : (
            <ol className="space-y-2">
              {activities.map((a) => (
                <li key={a.id} className="flex gap-3 rounded-2xl bg-amber-50 p-3">
                  <span className="w-14 shrink-0 font-extrabold text-violet-800">{a.time || "—"}</span>
                  <div className="min-w-0">
                    <p className="break-words font-extrabold">{a.title}</p>
                    {a.details && <p className="whitespace-pre-line break-words text-sm text-gray-700">{a.details}</p>}
                    {a.areas.length > 0 && <div className="mt-1"><AreaChips areas={a.areas} /></div>}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="card min-w-0" aria-labelledby="menu-h">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 id="menu-h" className="text-lg font-extrabold">🍎 {planLabel}&apos;s menu</h2>
            <Link className="text-sm font-bold text-violet-800 underline" href={`/menu/${planDay}`}>Change</Link>
          </div>
          {!hasMenu ? (
            <p className="text-sm text-gray-600">No menu set yet. <Link className="font-bold text-violet-800 underline" href="/menu">Set the weekly menu</Link></p>
          ) : (
            <dl className="space-y-2 text-sm">
              {MEALS.map((m) => (
                <div key={m.key} className="flex gap-2">
                  <dt className="w-28 shrink-0 font-extrabold text-gray-700">{m.icon} {m.label}</dt>
                  <dd className="min-w-0 break-words">{menu[m.key] || <span className="text-gray-400">—</span>}</dd>
                </div>
              ))}
              {menu.notes && <div className="flex gap-2"><dt className="w-28 shrink-0 font-extrabold text-gray-700">📝 Notes</dt><dd className="min-w-0 break-words">{menu.notes}</dd></div>}
            </dl>
          )}
          {dietary.length > 0 && (
            <div className="mt-3 rounded-2xl bg-rose-50 px-3 py-2 text-sm text-rose-900">
              <strong>⚠️ Allergies and diets (children in today):</strong>
              <ul>{dietary.map((c) => <li key={c.id}>{c.firstName}: {[c.allergies && `allergies: ${c.allergies}`, c.dietaryRequirements].filter(Boolean).join("; ")}</li>)}</ul>
            </div>
          )}
        </section>
      </div>

      <section className="card" aria-labelledby="here-h">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="here-h" className="text-lg font-extrabold">🧒 Who&apos;s here</h2>
          <Link className="text-sm font-bold text-violet-800 underline" href="/register">Sign children in or out</Link>
        </div>
        {children.length === 0 ? (
          <p className="text-sm">No children yet. <Link className="font-bold text-violet-800 underline" href="/children/new">Add a child</Link></p>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { title: "Here now", list: here, note: (id: string) => `In at ${formatTime(openBy.get(id)!.signInAt)}` },
              { title: "Gone home", list: gone, note: () => "" },
              { title: "Not in yet", list: notIn, note: () => "" },
            ].map((g) => (
              <div key={g.title} className="min-w-0">
                <h3 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-gray-600">{g.title} ({g.list.length})</h3>
                {g.list.length === 0 ? <p className="text-sm text-gray-500">None</p> : (
                  <ul className="space-y-2">
                    {g.list.map((c) => (
                      <li key={c.id} className="flex items-center gap-2 text-sm">
                        <Avatar size="sm" id={c.id} name={`${c.firstName} ${c.lastName}`} photo={c.photo} />
                        <span className="min-w-0"><span className="block truncate font-bold">{c.firstName} {c.lastName}</span>{g.note(c.id) && <span className="text-xs text-gray-600">{g.note(c.id)}</span>}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
