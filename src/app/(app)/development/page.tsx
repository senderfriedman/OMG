import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/time";
import { AREAS, ageInMonths, dueProgressCheck } from "@/lib/eyfs";
import { Avatar } from "@/components/Avatar";
import { PageTitle } from "@/components/PageTitle";

export const dynamic = "force-dynamic";

export default async function DevelopmentPage() {
  const user = await requireUser();
  const since = new Date();
  since.setUTCMonth(since.getUTCMonth() - 3);
  const children = await db.child.findMany({
    where: { settingId: user.settingId, leftDate: null },
    include: {
      photo: { select: { updatedAt: true } },
      observations: { select: { observedOn: true, areas: true }, orderBy: { observedOn: "desc" } },
      progressChecks: { select: { completedOn: true }, orderBy: { completedOn: "desc" }, take: 1 },
    },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
  });
  const checksDue = children.filter((c) => dueProgressCheck(c.dateOfBirth) && c.progressChecks.length === 0);

  return (
    <div className="space-y-6">
      <PageTitle icon="🌱">Development</PageTitle>
      <p className="max-w-3xl text-sm text-gray-700">
        Record what you notice about each child&apos;s learning, tagged to the seven EYFS areas, and plan their next steps.
      </p>

      {checksDue.length > 0 && (
        <section className="card border-amber-300 bg-amber-50">
          <h2 className="text-lg font-extrabold text-amber-900">Progress check at age two due</h2>
          <ul className="mt-2 list-disc pl-5 text-sm">
            {checksDue.map((c) => (
              <li key={c.id}>
                <Link className="text-violet-800 underline" href={`/development/${c.id}/check/new`}>{c.firstName} {c.lastName}</Link> ({ageInMonths(c.dateOfBirth)} months)
              </li>
            ))}
          </ul>
        </section>
      )}

      {children.length === 0 ? (
        <p className="card">No children yet.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {children.map((c) => {
            const recent = new Set(c.observations.filter((o) => o.observedOn >= since).flatMap((o) => o.areas));
            const last = c.observations[0]?.observedOn;
            return (
              <li key={c.id} className="card flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <Avatar id={c.id} name={`${c.firstName} ${c.lastName}`} photo={c.photo} />
                  <div>
                    <Link className="font-extrabold text-violet-800 underline" href={`/development/${c.id}`}>{c.firstName} {c.lastName}</Link>
                    <p className="text-sm text-gray-700">{ageInMonths(c.dateOfBirth)} months · {c.observations.length} observation(s)</p>
                  </div>
                </div>
                <p className="text-sm text-gray-700">Last observation: {last ? formatDate(last) : "none yet"}</p>
                <div>
                  <p className="mb-1 text-xs font-extrabold uppercase tracking-wide text-gray-600">Areas observed in the last 3 months</p>
                  <div className="flex flex-wrap gap-1">
                    {AREAS.map((a) => (
                      <span key={a.key} title={a.label} className={`pill ${recent.has(a.key) ? a.chip : "bg-gray-100 text-gray-500 line-through"}`}>
                        {a.short}<span className="sr-only">{recent.has(a.key) ? " — observed" : " — not observed"}</span>
                      </span>
                    ))}
                  </div>
                </div>
                <Link className="btn-primary mt-auto self-start" href={`/development/${c.id}`}>Open</Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
