import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, formatDateTime, localDay } from "@/lib/time";
import { informLabel } from "@/lib/inform";
import { InformParentForm } from "@/components/InformParentForm";
import { PrintButton } from "@/components/PrintButton";
import { markAccidentInformed, recordAgencyNotified, recordOfstedNotified, setSerious } from "../actions";
import { ofstedDeadline } from "../deadline";

export default async function AccidentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const a = await db.accident.findFirst({ where: { id, settingId: user.settingId }, include: { child: true, recordedBy: true, parentInformedBy: true } });
  if (!a) notFound();
  const deadline = ofstedDeadline(a.occurredAt);
  const overdue = !a.ofstedNotifiedAt && deadline < new Date();
  const today = localDay();

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link className="text-violet-800 underline" href="/accidents">← Accidents and injuries</Link>
        <PrintButton />
      </div>
      <section className="card">
        <h1 className="text-2xl font-extrabold">Accident / injury record — {a.child.firstName} {a.child.lastName}</h1>
        <p className="mb-4 text-sm text-gray-700">{user.setting.name}</p>
        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <div><dt className="font-medium text-gray-600">Date and time</dt><dd>{formatDateTime(a.occurredAt)}</dd></div>
          <div><dt className="font-medium text-gray-600">Where</dt><dd>{a.location}</dd></div>
          <div className="sm:col-span-2"><dt className="font-medium text-gray-600">What happened</dt><dd className="whitespace-pre-line">{a.whatHappened}</dd></div>
          <div className="sm:col-span-2"><dt className="font-medium text-gray-600">Injury</dt><dd className="whitespace-pre-line">{a.injury}</dd></div>
          <div className="sm:col-span-2"><dt className="font-medium text-gray-600">First aid given</dt><dd className="whitespace-pre-line">{a.firstAid}</dd></div>
          <div><dt className="font-medium text-gray-600">Recorded by</dt><dd>{a.recordedBy?.name ?? "—"} on {formatDateTime(a.createdAt)}</dd></div>
          <div>
            <dt className="font-medium text-gray-600">Parent informed</dt>
            <dd>{a.parentInformedAt ? `${formatDateTime(a.parentInformedAt)} (${informLabel(a.parentInformedHow)}) by ${a.parentInformedBy?.name ?? "—"}` : <span className="font-extrabold text-amber-800">Not yet</span>}</dd>
          </div>
          {a.serious && (
            <>
              <div><dt className="font-medium text-gray-600">Ofsted notified</dt><dd>{a.ofstedNotifiedAt ? `${formatDate(a.ofstedNotifiedAt)}${a.ofstedReference ? ` (ref. ${a.ofstedReference})` : ""}` : <span className={`font-extrabold ${overdue ? "text-red-700" : "text-amber-800"}`}>Not yet — due by {formatDate(deadline)}{overdue && " (overdue)"}</span>}</dd></div>
              <div><dt className="font-medium text-gray-600">Local child protection agency notified</dt><dd>{a.agencyNotifiedAt ? formatDate(a.agencyNotifiedAt) : <span className="font-extrabold text-amber-800">Not yet</span>}</dd></div>
            </>
          )}
        </dl>
      </section>

      <div className="no-print space-y-6">
        {!a.parentInformedAt && (
          <section className="card">
            <h2 className="mb-1 text-lg font-extrabold">Tell the parent</h2>
            <p className="mb-3 text-sm text-gray-600">Parents must be told the same day, or as soon as reasonably practicable.</p>
            <InformParentForm id={a.id} action={markAccidentInformed.bind(null, a.id)} />
          </section>
        )}

        {a.serious && !a.ofstedNotifiedAt && (
          <section className="card">
            <h2 className="mb-1 text-lg font-extrabold">Ofsted notification</h2>
            <p className="mb-3 text-sm text-gray-600">Notify Ofsted as soon as reasonably practicable, and by {formatDate(deadline)} at the latest. Then record it here.</p>
            <form action={recordOfstedNotified.bind(null, a.id)} className="flex flex-wrap items-end gap-2">
              <div><label className="label" htmlFor="o-date">Date notified</label><input className="input" id="o-date" name="date" type="date" defaultValue={today} max={today} required /></div>
              <div><label className="label" htmlFor="o-ref">Ofsted reference (optional)</label><input className="input" id="o-ref" name="reference" /></div>
              <button className="btn-primary" type="submit">Record Ofsted notified</button>
            </form>
          </section>
        )}

        {a.serious && !a.agencyNotifiedAt && (
          <section className="card">
            <h2 className="mb-3 text-lg font-extrabold">Local child protection agency notification</h2>
            <form action={recordAgencyNotified.bind(null, a.id)} className="flex flex-wrap items-end gap-2">
              <div><label className="label" htmlFor="g-date">Date notified</label><input className="input" id="g-date" name="date" type="date" defaultValue={today} max={today} required /></div>
              <button className="btn-primary" type="submit">Record agency notified</button>
            </form>
          </section>
        )}

        {!a.ofstedNotifiedAt && !a.agencyNotifiedAt && (
          <form action={setSerious.bind(null, a.id, !a.serious)}>
            <button className="btn-secondary" type="submit">{a.serious ? "Not serious — remove the notification requirement" : "Mark as serious (needs Ofsted notification)"}</button>
          </form>
        )}
      </div>
    </div>
  );
}
