import { requireUser } from "@/lib/auth";
import { PageTitle } from "@/components/PageTitle";
import { db } from "@/lib/db";
import { dayToDate, formatDay, formatTime, localDay } from "@/lib/time";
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

  const [children, attendance, dosesToTell, accidentsToTell, riskDone, logo] = await Promise.all([
    db.child.findMany({
      where: { settingId: user.settingId, OR: [{ leftDate: null }, { leftDate: { gte: day } }], AND: [{ OR: [{ startDate: null }, { startDate: { lte: day } }] }] },
      include: { photo: { select: { updatedAt: true } }, contacts: { where: { canCollect: true }, orderBy: { sortOrder: "asc" } } },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    }),
    db.attendance.findMany({ where: { settingId: user.settingId, day }, orderBy: { signInAt: "asc" } }),
    db.medicineDose.count({ where: { settingId: user.settingId, parentInformedAt: null } }),
    db.accident.count({ where: { settingId: user.settingId, parentInformedAt: null } }),
    db.riskAssessment.count({ where: { settingId: user.settingId, day } }),
    user.role === "OWNER" ? db.settingLogo.count({ where: { settingId: user.settingId } }) : 1,
  ]);

  const present = attendance.filter((a) => !a.signOutAt);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <PageTitle icon="📋">Register</PageTitle>
        <p className="text-gray-700">{formatDay(today)}</p>
      </div>

      {logo === 0 && (
        <section className="card flex flex-wrap items-center justify-between gap-3 border-violet-200 bg-violet-50 text-sm">
          <p><strong>🎨 Make OMG yours:</strong> add your setting&apos;s logo and we&apos;ll match the colours to it.</p>
          <Link className="btn-primary min-h-9 px-4" href="/setting">Add your logo</Link>
        </section>
      )}

      {riskDone === 0 && (
        <section className="card flex flex-wrap items-center justify-between gap-3 border-sky-300 bg-sky-50 text-sm text-sky-950">
          <p><strong>🦺 Today&apos;s risk check isn&apos;t done yet.</strong> It only takes a minute.</p>
          <Link className="btn-primary min-h-9 px-4" href="/risk">Do it now</Link>
        </section>
      )}

      {(dosesToTell > 0 || accidentsToTell > 0) && (
        <section role="status" className="card border-amber-300 bg-amber-50 text-sm text-amber-900">
          <strong>Parents still to be told:</strong>{" "}
          {dosesToTell > 0 && <Link className="underline" href="/medicines">{dosesToTell} medicine dose(s)</Link>}
          {dosesToTell > 0 && accidentsToTell > 0 && " · "}
          {accidentsToTell > 0 && <Link className="underline" href="/accidents">{accidentsToTell} accident(s) or injuries</Link>}
        </section>
      )}

      <section aria-labelledby="children-h" className="card">
        <h2 id="children-h" className="text-lg font-extrabold">Children</h2>
        <p className="text-sm text-gray-600"><strong>{present.length}</strong> here now. Leave the time blank to use the current time.</p>
        {children.length === 0 ? (
          <p className="mt-3 text-sm">No children yet. <Link className="text-violet-800 underline" href="/children/new">Add a child</Link>.</p>
        ) : (
          <ul className="divide-y divide-[#f3ebdf]">
            {children.map((c) => {
              const mine = attendance.filter((a) => a.childId === c.id);
              const open = mine.find((a) => !a.signOutAt);
              return (
                <ChildRow
                  key={`${c.id}-${open?.id ?? "out"}`}
                  child={{ id: c.id, name: `${c.firstName} ${c.lastName}`, age: ageLabel(c.dateOfBirth), allergies: c.allergies, photo: c.photo }}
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
