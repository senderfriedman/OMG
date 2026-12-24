import Link from "next/link";
import { PageTitle } from "@/components/PageTitle";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDay, formatTime } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function RiskHistoryPage() {
  const user = await requireUser();
  const checks = await db.riskAssessment.findMany({
    where: { settingId: user.settingId },
    orderBy: { day: "desc" },
    take: 120,
    include: { entries: { where: { result: "ISSUE" }, select: { id: true } } },
  });
  return (
    <div className="space-y-6">
      <PageTitle icon="🦺">Past risk checks</PageTitle>
      <Link className="btn-secondary" href="/risk">Back to today</Link>
      <section className="card">
        {checks.length === 0 ? <p>No checks saved yet.</p> : (
          <ul className="divide-y divide-[#f3ebdf]">
            {checks.map((c) => {
              const day = c.day.toISOString().slice(0, 10);
              return (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <Link className="font-bold text-violet-800 underline" href={`/risk/${day}`}>{formatDay(day)}</Link>
                    <p className="text-sm text-gray-600">{c.completedByName} at {formatTime(c.completedAt)}</p>
                  </div>
                  {c.entries.length > 0
                    ? <span className="pill bg-red-100 text-red-900">{c.entries.length} issue{c.entries.length > 1 ? "s" : ""} dealt with</span>
                    : <span className="pill bg-lime-100 text-lime-900">All OK</span>}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
