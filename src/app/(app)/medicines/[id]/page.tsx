import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, formatDateTime, localDay } from "@/lib/time";
import { informLabel } from "@/lib/inform";
import { InformParentForm } from "@/components/InformParentForm";
import { PrintButton } from "@/components/PrintButton";
import { endPermission, markDoseInformed, recordDose } from "../actions";
import { DoseForm } from "./DoseForm";

export default async function PermissionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const p = await db.medicinePermission.findFirst({
    where: { id, settingId: user.settingId },
    include: { child: true, recordedBy: true, doses: { include: { givenBy: true, parentInformedBy: true }, orderBy: { givenAt: "desc" } } },
  });
  if (!p) notFound();
  const today = localDay();
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const inDates = today >= iso(p.startDate) && (!p.endDate || today <= iso(p.endDate));
  const active = !p.endedAt && inDates;

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link className="text-violet-800 underline" href="/medicines">← Medicines</Link>
        <PrintButton />
      </div>
      <section className="card">
        <h1 className="text-2xl font-extrabold">{p.medicineName} — {p.child.firstName} {p.child.lastName}</h1>
        <p className="mb-4 text-sm text-gray-700">{p.endedAt ? `Permission ended ${formatDateTime(p.endedAt)}` : inDates ? "Permission active" : "Outside the permission dates"}</p>
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          <div><dt className="font-medium text-gray-600">Prescribed</dt><dd>{p.prescribed ? "Yes" : "No"}</dd></div>
          <div><dt className="font-medium text-gray-600">Dose and how to give it</dt><dd>{p.dosage}</dd></div>
          <div><dt className="font-medium text-gray-600">When to give it</dt><dd>{p.whenToGive}</dd></div>
          <div><dt className="font-medium text-gray-600">Dates</dt><dd>{formatDate(p.startDate)} – {p.endDate ? formatDate(p.endDate) : "no end date"}</dd></div>
          <div><dt className="font-medium text-gray-600">Written permission</dt><dd>{p.parentName}, {formatDate(p.permissionDate)} ({p.permissionForm})</dd></div>
          <div><dt className="font-medium text-gray-600">Recorded by</dt><dd>{p.recordedBy?.name ?? "—"}</dd></div>
          {p.child.allergies && <div><dt className="font-medium text-gray-600">Child&apos;s allergies</dt><dd className="font-extrabold text-red-700">{p.child.allergies}</dd></div>}
          {p.notes && <div className="sm:col-span-2"><dt className="font-medium text-gray-600">Notes</dt><dd>{p.notes}</dd></div>}
        </dl>
        {!p.endedAt && (
          <form action={endPermission.bind(null, p.id)} className="no-print mt-4">
            <button className="btn-secondary" type="submit">End permission (course finished or withdrawn)</button>
          </form>
        )}
      </section>

      {active && (
        <section className="card no-print">
          <h2 className="mb-3 text-lg font-extrabold">Record a dose</h2>
          <DoseForm action={recordDose.bind(null, p.id)} defaultDose={p.dosage} />
        </section>
      )}

      <section className="card">
        <h2 className="mb-3 text-lg font-extrabold">Doses given</h2>
        {p.doses.length === 0 ? (
          <p className="text-sm">No doses recorded.</p>
        ) : (
          <ul className="divide-y divide-[#f3ebdf]">
            {p.doses.map((d) => (
              <li key={d.id} className="flex flex-wrap items-end justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-extrabold">{formatDateTime(d.givenAt)} — {d.dose}</p>
                  <p>Given by {d.givenBy?.name ?? "—"}{d.notes && ` · ${d.notes}`}</p>
                  {d.parentInformedAt ? (
                    <p className="text-violet-800">Parent informed {formatDateTime(d.parentInformedAt)} ({informLabel(d.parentInformedHow)}) by {d.parentInformedBy?.name ?? "—"}</p>
                  ) : (
                    <p className="font-extrabold text-amber-800">Parent not yet informed</p>
                  )}
                </div>
                {!d.parentInformedAt && <div className="no-print"><InformParentForm id={d.id} action={markDoseInformed.bind(null, d.id)} /></div>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
