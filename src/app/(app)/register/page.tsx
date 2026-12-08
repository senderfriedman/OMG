import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkRatios } from "@/lib/ratios";
import { dayToDate, formatDay, formatTime, localDay } from "@/lib/time";
import { endDuty, startDuty } from "./actions";
import { ChildRow } from "./ChildRow";
import Link from "next/link";

export const dynamic = "force-dynamic";

function ageLabel(dob: Date) {
  const now = new Date();
  let months = (now.getUTCFullYear() - dob.getUTCFullYear()) * 12 + now.getUTCMonth() - dob.getUTCMonth();
  if (now.getUTCDate() < dob.getUTCDate()) months--;
  return months < 24 ? `${months} months` : `${Math.floor(months / 12)} yrs`;
}

export default async function RegisterPage() {
  const user = await requireUser();
  const today = localDay();
  const day = dayToDate(today);

  const [children, attendance, staff, duty] = await Promise.all([
    db.child.findMany({
      where: { settingId: user.settingId, OR: [{ leftDate: null }, { leftDate: { gte: day } }], AND: [{ OR: [{ startDate: null }, { startDate: { lte: day } }] }] },
      include: { contacts: { where: { canCollect: true }, orderBy: { sortOrder: "asc" } } },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    }),
    db.attendance.findMany({ where: { settingId: user.settingId, day }, orderBy: { signInAt: "asc" } }),
    db.user.findMany({ where: { settingId: user.settingId, active: true }, orderBy: [{ role: "asc" }, { name: "asc" }] }),
    db.staffAttendance.findMany({ where: { settingId: user.settingId, day }, orderBy: { startAt: "asc" } }),
  ]);

  const openDuty = duty.filter((d) => !d.endAt);
  const present = attendance.filter((a) => !a.signOutAt);
  const presentDobs = present.map((a) => children.find((c) => c.id === a.childId)?.dateOfBirth).filter((d): d is Date => !!d);
  const ratio = checkRatios(openDuty.length, presentDobs);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-semibold">Register</h1>
        <p className="text-gray-700">{formatDay(today)}</p>
      </div>

      <section aria-labelledby="ratio-h" className={`card ${ratio.issues.length ? "border-red-300 bg-red-50" : ""}`}>
        <h2 id="ratio-h" className="text-lg font-semibold">Ratios now</h2>
        <p className="mt-1 text-sm">
          <strong>{present.length}</strong> children present · <strong>{ratio.adults}</strong> adult(s) on duty ·
          under 8: {ratio.under8}/{ratio.limits.under8} · young children: {ratio.young}/{ratio.limits.young} · under 1: {ratio.under1}/{ratio.limits.under1}
        </p>
        {ratio.issues.length > 0 ? (
          <ul role="alert" className="mt-2 list-disc pl-5 text-sm font-semibold text-red-800">
            {ratio.issues.map((i) => <li key={i}>{i}</li>)}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-teal-800">Within EYFS childminder ratios.</p>
        )}
      </section>

      <section aria-labelledby="staff-h" className="card">
        <h2 id="staff-h" className="mb-2 text-lg font-semibold">Adults on duty</h2>
        <ul className="divide-y divide-gray-100">
          {staff.map((s) => {
            const open = openDuty.find((d) => d.userId === s.id);
            const done = duty.filter((d) => d.userId === s.id && d.endAt);
            return (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                <div className="text-sm">
                  <span className="font-medium">{s.name}</span>{" "}
                  <span className="text-gray-600">({s.role === "OWNER" ? "Childminder" : "Assistant"})</span>
                  <span className="ml-2 text-gray-700">
                    {open ? `On duty since ${formatTime(open.startAt)}` : done.length ? `Off duty — ${done.map((d) => `${formatTime(d.startAt)}–${formatTime(d.endAt)}`).join(", ")}` : "Not on duty"}
                  </span>
                </div>
                {open ? (
                  <form action={endDuty.bind(null, open.id)}><button className="btn-secondary" type="submit">End duty</button></form>
                ) : (
                  <form action={startDuty.bind(null, s.id)}><button className="btn-primary" type="submit">Start duty</button></form>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="children-h" className="card">
        <h2 id="children-h" className="text-lg font-semibold">Children</h2>
        <p className="text-sm text-gray-600">Leave the time blank to use the current time.</p>
        {children.length === 0 ? (
          <p className="mt-3 text-sm">No children yet. <Link className="text-teal-800 underline" href="/children/new">Add a child</Link>.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {children.map((c) => {
              const mine = attendance.filter((a) => a.childId === c.id);
              const open = mine.find((a) => !a.signOutAt);
              return (
                <ChildRow
                  key={`${c.id}-${open?.id ?? "out"}`}
                  child={{ id: c.id, name: `${c.firstName} ${c.lastName}`, age: ageLabel(c.dateOfBirth), allergies: c.allergies }}
                  open={open ? { id: open.id, signInAt: formatTime(open.signInAt), droppedOffBy: open.droppedOffBy } : null}
                  sessionsToday={mine.filter((a) => a.signOutAt).map((a) => ({ in: formatTime(a.signInAt), out: formatTime(a.signOutAt), collectedBy: a.collectedBy, notAuthorised: a.collectorNotAuthorised }))}
                  collectors={c.contacts.map((p) => ({ id: p.id, label: `${p.name} (${p.relationship})` }))}
                />
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
