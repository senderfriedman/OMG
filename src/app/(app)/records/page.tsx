import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { dayToDate, formatDay, formatDuration, formatTime, isValidDay, localDay, minutesBetween } from "@/lib/time";
import { PrintButton } from "@/components/PrintButton";

export const dynamic = "force-dynamic";

export default async function RecordsPage({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  const user = await requireUser();
  const requested = (await searchParams).day;
  const dayStr = isValidDay(requested) ? requested : localDay();
  const day = dayToDate(dayStr);

  const [attendance, duty] = await Promise.all([
    db.attendance.findMany({ where: { settingId: user.settingId, day }, include: { child: true }, orderBy: [{ child: { firstName: "asc" } }, { signInAt: "asc" }] }),
    db.staffAttendance.findMany({ where: { settingId: user.settingId, day }, include: { user: true }, orderBy: { startAt: "asc" } }),
  ]);

  const prev = new Date(day); prev.setUTCDate(prev.getUTCDate() - 1);
  const next = new Date(day); next.setUTCDate(next.getUTCDate() + 1);
  const iso = (d: Date) => d.toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-semibold">Daily records</h1>
        <form className="flex flex-wrap items-end gap-2">
          <Link className="btn-secondary" href={`/records?day=${iso(prev)}`}>← Previous day</Link>
          <div>
            <label className="label" htmlFor="day">Date</label>
            <input className="input" id="day" name="day" type="date" defaultValue={dayStr} />
          </div>
          <button className="btn-secondary" type="submit">Show</button>
          <Link className="btn-secondary" href={`/records?day=${iso(next)}`}>Next day →</Link>
          <PrintButton />
        </form>
      </div>

      <section className="card">
        <h2 className="text-lg font-semibold">Daily attendance record — {formatDay(dayStr)}</h2>
        <p className="mb-4 text-sm text-gray-700">{user.setting.name}{user.setting.ofstedNumber && ` · Ofsted no. ${user.setting.ofstedNumber}`}</p>
        {attendance.length === 0 ? (
          <p className="text-sm">No children were signed in on this day.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="th">Child</th><th className="th">Key person</th><th className="th">Arrived</th><th className="th">Left</th>
                  <th className="th">Hours</th><th className="th">Dropped off by</th><th className="th">Collected by</th><th className="th no-print"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {attendance.map((a) => (
                  <tr key={a.id}>
                    <td className="td font-medium">{a.child.firstName} {a.child.lastName}</td>
                    <td className="td">{a.keyPersonName || "—"}</td>
                    <td className="td">{formatTime(a.signInAt)}</td>
                    <td className="td">{a.signOutAt ? formatTime(a.signOutAt) : <span className="font-semibold text-red-700">Not signed out</span>}</td>
                    <td className="td">{a.signOutAt ? formatDuration(minutesBetween(a.signInAt, a.signOutAt)) : "—"}</td>
                    <td className="td">{a.droppedOffBy}</td>
                    <td className="td">
                      {a.collectedBy}
                      {a.collectorNotAuthorised && <span className="block text-xs font-semibold text-amber-800">Not on collection list — checked with parent</span>}
                      {a.notes && <span className="block text-xs text-gray-600">Note: {a.notes}</span>}
                    </td>
                    <td className="td no-print">
                      {user.role === "OWNER" && <Link className="text-teal-800 underline" href={`/records/${a.id}`}>Correct</Link>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <h2 className="mb-2 text-lg font-semibold">Adults on duty</h2>
        {duty.length === 0 ? (
          <p className="text-sm">No adults were recorded as on duty.</p>
        ) : (
          <ul className="text-sm">
            {duty.map((d) => (
              <li key={d.id}>{d.user.name} ({d.user.role === "OWNER" ? "Childminder" : "Assistant"}): {formatTime(d.startAt)}–{d.endAt ? formatTime(d.endAt) : "not ended"}</li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
