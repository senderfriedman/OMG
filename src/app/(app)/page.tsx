import Link from "next/link";
import { SESSIONS } from "@/lib/sessions";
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

function Stat({ icon, label, value, note, bg }: { icon: string; label: string; value: string | number; note?: string; bg: string }) {
  return (
    <div className={`flex min-w-0 flex-col items-start gap-2 rounded-3xl p-4 sm:flex-row sm:items-center sm:gap-3 ${bg}`}>
      <span aria-hidden="true" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/80 text-xl sm:h-12 sm:w-12 sm:text-2xl">{icon}</span>
      <div className="min-w-0">
        <dt className="text-sm font-semibold text-gray-700">{label}</dt>
        <dd className="font-display text-2xl font-extrabold leading-tight text-gray-900">{value}</dd>
        {note && <dd className="truncate text-xs text-gray-600">{note}</dd>}
      </div>
    </div>
  );
}

const linkCls = "text-sm font-semibold text-violet-700 hover:text-violet-900";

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
    db.plannedActivity.findMany({ where: { settingId: user.settingId, day: dayToDate(planDay) }, orderBy: [{ session: "asc" }, { time: "asc" }, { createdAt: "asc" }] }),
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

  const tasks = [
    ...(riskDone === 0 ? [{ icon: "🦺", text: "Today's risk check isn't done yet", href: "/risk", action: "Do it now" }] : []),
    ...(dosesToTell > 0 ? [{ icon: "💊", text: `Tell parents about ${dosesToTell} medicine ${dosesToTell === 1 ? "dose" : "doses"}`, href: "/medicines", action: "View" }] : []),
    ...(accidentsToTell > 0 ? [{ icon: "🩹", text: `Tell parents about ${accidentsToTell} ${accidentsToTell === 1 ? "accident" : "accidents"}`, href: "/accidents", action: "View" }] : []),
    ...(logo === 0 ? [{ icon: "🎨", text: "Add your setting's logo to match the app's colours", href: "/setting#logo-h", action: "Add logo" }] : []),
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">{formatDay(today)}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{greeting()}, {user.name.split(" ")[0]}! <span aria-hidden="true">👋</span></h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link className="btn-primary" href="/register"><span aria-hidden="true">📋</span> Open the register</Link>
          <Link className="btn-secondary" href="/accidents/new"><span aria-hidden="true">🩹</span> Record an accident</Link>
        </div>
      </div>

      {/* What needs doing comes first. */}
      {tasks.length > 0 ? (
        <section aria-labelledby="todo-h" className="card border-amber-200 p-0 sm:p-0">
          <h2 id="todo-h" className="border-b border-amber-100 px-5 py-3 text-base">✅ Needs your attention <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 font-sans text-xs font-semibold text-amber-900">{tasks.length}</span></h2>
          <ul className="divide-y divide-gray-100">
            {tasks.map((t) => (
              <li key={t.text} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <span className="flex items-center gap-3 text-sm text-gray-800"><span aria-hidden="true" className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-50">{t.icon}</span>{t.text}</span>
                <Link className={linkCls} href={t.href}>{t.action} <span aria-hidden="true">→</span><span className="sr-only">: {t.text}</span></Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p role="status" className="flex items-center gap-2 rounded-full bg-lime-50 px-4 py-2 text-sm font-semibold text-lime-900"><span aria-hidden="true">🌈</span>All caught up: risk check done and parents told.</p>
      )}

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon="🧒" bg="bg-violet-100" label="Here now" value={here.length} note={here.length ? `Last in ${formatTime(attendance.filter((a) => !a.signOutAt).at(-1)!.signInAt)}` : "No one signed in"} />
        <Stat icon="🚪" bg="bg-sky-100" label="Not in yet" value={notIn.length} note={`${children.length} on roll`} />
        <Stat icon="🏡" bg="bg-rose-100" label="Gone home" value={gone.length} note={`${attendedIds.size} attended today`} />
        <Stat icon="🦺" bg={riskDone ? "bg-lime-100" : "bg-amber-100"} label="Risk check" value={riskDone ? "Done ✓" : "To do"} note={riskDone ? "Checked today" : "Takes a minute"} />
      </dl>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="card min-w-0 lg:col-span-3" aria-labelledby="here-h">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 id="here-h" className="text-lg">🧸 Who&apos;s here</h2>
            <Link className={linkCls} href="/register">Register →</Link>
          </div>
          {children.length === 0 ? (
            <p className="text-sm text-gray-600">No children yet. <Link className={linkCls} href="/children/new">Add a child</Link></p>
          ) : (
            <>
              {here.length === 0 ? (
                <p className="rounded-2xl bg-amber-50/70 px-4 py-6 text-center text-sm text-gray-600"><span aria-hidden="true" className="mb-1 block text-2xl">🧩</span>No children signed in right now.</p>
              ) : (
                <ul className="grid gap-2 sm:grid-cols-2">
                  {here.map((c) => (
                    <li key={c.id} className="flex items-center gap-3 rounded-2xl bg-amber-50/70 px-3 py-2">
                      <Avatar size="sm" id={c.id} name={`${c.firstName} ${c.lastName}`} photo={c.photo} />
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold">{c.firstName} {c.lastName}</span>
                      <span className="text-xs text-gray-500">in {formatTime(openBy.get(c.id)!.signInAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-5 grid gap-4 border-t border-gray-100 pt-4 text-sm sm:grid-cols-2">
                {[{ title: "Not in yet", list: notIn }, { title: "Gone home", list: gone }].map((g) => (
                  <div key={g.title} className="min-w-0">
                    <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">{g.title} · {g.list.length}</h3>
                    <p className="text-gray-700">{g.list.length ? g.list.map((c) => `${c.firstName} ${c.lastName.slice(0, 1)}.`).join(", ") : <span className="text-gray-400">None</span>}</p>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        <div className="min-w-0 space-y-6 lg:col-span-2">
          <section className="card" aria-labelledby="plan-h">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 id="plan-h" className="text-lg">🎨 {planLabel}&apos;s plan</h2>
              <Link className={linkCls} href={`/planner?view=week&week=${weekStart(planDay)}`}>Planner →</Link>
            </div>
            {theme && <p className="mb-3 inline-block rounded-full bg-violet-50 px-3 py-1 text-sm text-gray-700">🌟 Theme: <span className="font-semibold text-violet-800">{theme.theme}</span></p>}
            {activities.length === 0 ? (
              <p className="text-sm text-gray-500">Nothing planned yet. <Link className={linkCls} href={`/planner/new?day=${planDay}`}>Plan an activity</Link></p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {SESSIONS.map((x) => {
                  const part = activities.filter((a) => a.session === x.key);
                  return (
                    <div key={x.key} className={`min-w-0 rounded-2xl p-3 ${x.key === "MORNING" ? "bg-amber-50" : "bg-sky-50"}`}>
                      <h3 className="mb-2 text-sm font-extrabold text-gray-700"><span aria-hidden="true">{x.icon}</span> {x.label}</h3>
                      {part.length === 0 ? (
                        <p className="text-sm text-gray-500">Nothing planned</p>
                      ) : (
                        <ul className="space-y-2">
                          {part.map((a) => (
                            <li key={a.id}>
                              {a.time && <p className="text-xs font-semibold text-gray-500">{a.time}</p>}
                              <p className="break-words text-sm font-semibold">{a.title}</p>
                              {a.areas.length > 0 && <div className="mt-1"><AreaChips areas={a.areas} /></div>}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="card" aria-labelledby="menu-h">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 id="menu-h" className="text-lg">🍎 {planLabel}&apos;s menu</h2>
              <Link className={linkCls} href={`/menu/${planDay}`}>Change →</Link>
            </div>
            {!hasMenu ? (
              <p className="text-sm text-gray-500">No menu set yet. <Link className={linkCls} href="/menu">Set the weekly menu</Link></p>
            ) : (
              <dl className="divide-y divide-gray-100 text-sm">
                {MEALS.map((m) => (
                  <div key={m.key} className="flex gap-3 py-2 first:pt-0 last:pb-0">
                    <dt className="w-28 shrink-0 text-gray-500"><span aria-hidden="true">{m.icon}</span> {m.label}</dt>
                    <dd className="min-w-0 break-words font-medium">{menu[m.key] || <span className="text-gray-400">—</span>}</dd>
                  </div>
                ))}
                {menu.notes && <div className="flex gap-3 py-2"><dt className="w-24 shrink-0 text-gray-500">Notes</dt><dd className="min-w-0 break-words">{menu.notes}</dd></div>}
              </dl>
            )}
            {dietary.length > 0 && (
              <div className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-900">
                <p className="font-semibold">Allergies and diets today</p>
                <ul>{dietary.map((c) => <li key={c.id}>{c.firstName}: {[c.allergies && `allergic to ${c.allergies}`, c.dietaryRequirements].filter(Boolean).join("; ")}</li>)}</ul>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
