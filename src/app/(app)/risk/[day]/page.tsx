import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/PageTitle";
import { PrintButton } from "@/components/PrintButton";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { dayToDate, formatDay, formatTime, isValidDay } from "@/lib/time";
import { AREAS } from "@/lib/risk";

export const dynamic = "force-dynamic";

const RESULT = { OK: ["OK", "bg-lime-100 text-lime-900"], ISSUE: ["Issue", "bg-red-100 text-red-900"], NA: ["Not today", "bg-gray-100 text-gray-800"] } as const;

export default async function RiskDayPage({ params }: { params: Promise<{ day: string }> }) {
  const user = await requireUser();
  const { day } = await params;
  if (!isValidDay(day)) notFound();
  const check = await db.riskAssessment.findUnique({
    where: { settingId_day: { settingId: user.settingId, day: dayToDate(day) } },
    include: { entries: { orderBy: { sortOrder: "asc" } } },
  });
  if (!check) notFound();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <PageTitle icon="🦺">Risk check: {formatDay(day)}</PageTitle>
        <div className="no-print flex gap-2"><Link className="btn-secondary" href="/risk/history">All checks</Link><PrintButton /></div>
      </div>
      <p className="text-gray-700">{user.setting.name} · Checked by <strong>{check.completedByName}</strong> at {formatTime(check.completedAt)}</p>
      {AREAS.map((a) => {
        const rows = check.entries.filter((e) => e.area === a.value);
        if (rows.length === 0) return null;
        return (
          <section key={a.value} className="card">
            <h2 className="text-lg font-extrabold">{a.icon} {a.label}</h2>
            <ul className="divide-y divide-[#f3ebdf]">
              {rows.map((e) => (
                <li key={e.id} className="flex flex-wrap items-start justify-between gap-2 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="break-words">{e.label}</p>
                    {e.action && <p className="break-words text-sm text-red-900"><strong>Action taken:</strong> {e.action}</p>}
                  </div>
                  <span className={`pill ${RESULT[e.result][1]}`}>{RESULT[e.result][0]}</span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {check.notes && <section className="card"><h2 className="text-lg font-extrabold">Notes</h2><p className="whitespace-pre-wrap break-words">{check.notes}</p></section>}
    </div>
  );
}
