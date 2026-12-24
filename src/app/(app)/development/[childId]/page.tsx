import Link from "next/link";
import { notFound } from "next/navigation";
import type { EyfsArea } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, localDay } from "@/lib/time";
import { AREAS, ageInMonths, dueProgressCheck } from "@/lib/eyfs";
import { Avatar } from "@/components/Avatar";
import { AreaChips } from "@/components/AreaChips";
import { PrintButton } from "@/components/PrintButton";
import { addObservation, deleteObservation } from "../actions";
import { ObservationForm } from "./ObservationForm";

export const dynamic = "force-dynamic";

export default async function ChildDevelopmentPage({ params, searchParams }: { params: Promise<{ childId: string }>; searchParams: Promise<{ area?: string }> }) {
  const { childId } = await params;
  const areaParam = (await searchParams).area;
  const area = AREAS.find((a) => a.key === areaParam)?.key as EyfsArea | undefined;
  const user = await requireUser();
  const child = await db.child.findFirst({
    where: { id: childId, settingId: user.settingId },
    include: {
      photo: { select: { updatedAt: true } },
      observations: { where: area ? { areas: { has: area } } : {}, include: { recordedBy: true }, orderBy: [{ observedOn: "desc" }, { createdAt: "desc" }] },
      progressChecks: { orderBy: { completedOn: "desc" } },
    },
  });
  if (!child) notFound();
  const name = `${child.firstName} ${child.lastName}`;
  const months = ageInMonths(child.dateOfBirth);

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link className="text-violet-800 underline" href="/development">← Development</Link>
        <PrintButton />
      </div>
      <h1 className="flex items-center gap-3 text-2xl font-extrabold sm:text-3xl"><Avatar id={child.id} name={name} photo={child.photo} />{name}<span className="text-base font-bold text-gray-600">{months} months</span></h1>

      <section className="card no-print">
        <h2 className="mb-3 text-lg font-extrabold">Add an observation</h2>
        <ObservationForm action={addObservation.bind(null, child.id)} today={localDay()} />
      </section>

      <section className="card">
        <h2 className="mb-1 text-lg font-extrabold">Progress check at age two</h2>
        {child.progressChecks.length > 0 ? (
          <ul className="mt-2 text-sm">
            {child.progressChecks.map((p) => (
              <li key={p.id}>
                <Link className="text-violet-800 underline" href={`/development/check/${p.id}`}>Completed {formatDate(p.completedOn)}</Link>
                {p.parentSharedOn ? ` · shared with parents ${formatDate(p.parentSharedOn)}` : <span className="font-bold text-amber-800"> · not yet shared with parents</span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-gray-700">
            {dueProgressCheck(child.dateOfBirth) ? <strong className="text-amber-800">Due now — {name} is between two and three.</strong> : months < 24 ? "Due when the child is between two and three." : "Not recorded."}
          </p>
        )}
        {months < 36 && (
          <Link className="btn-secondary no-print mt-3" href={`/development/${child.id}/check/new`}>Record progress check</Link>
        )}
      </section>

      <section className="card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold">Learning journey</h2>
          <nav aria-label="Filter by area" className="no-print flex flex-wrap gap-1">
            <Link href={`/development/${child.id}`} aria-current={!area ? "page" : undefined} className={`pill ${!area ? "bg-violet-600 text-white" : "bg-gray-100 text-gray-800"}`}>All</Link>
            {AREAS.map((a) => (
              <Link key={a.key} href={`/development/${child.id}?area=${a.key}`} aria-current={area === a.key ? "page" : undefined} title={a.label}
                className={`pill ${area === a.key ? "bg-violet-600 text-white" : a.chip}`}>{a.short}</Link>
            ))}
          </nav>
        </div>
        {child.observations.length === 0 ? (
          <p className="text-sm">No observations{area ? " in this area" : ""} yet.</p>
        ) : (
          <ol className="space-y-3">
            {child.observations.map((o) => (
              <li key={o.id} className="rounded-2xl border-2 border-[#f3ebdf] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-extrabold">{formatDate(o.observedOn)} <span className="font-semibold text-gray-600">· {o.recordedBy?.name ?? "—"}</span></p>
                  <AreaChips areas={o.areas} />
                </div>
                <p className="mt-2 whitespace-pre-line text-sm">{o.note}</p>
                {o.nextSteps && <p className="mt-2 text-sm"><strong>Next steps:</strong> {o.nextSteps}</p>}
                {(user.role === "OWNER" || o.recordedById === user.id) && (
                  <form action={deleteObservation.bind(null, o.id)} className="no-print mt-2">
                    <button className="text-sm text-rose-700 underline" type="submit" aria-label={`Delete observation from ${formatDate(o.observedOn)}`}>Delete</button>
                  </form>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
