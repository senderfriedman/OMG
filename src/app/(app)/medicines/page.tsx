import Link from "next/link";
import { PageTitle } from "@/components/PageTitle";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function MedicinesPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const user = await requireUser();
  const showEnded = (await searchParams).show === "all";
  const [permissions, uninformed] = await Promise.all([
    db.medicinePermission.findMany({
      where: { settingId: user.settingId, ...(showEnded ? {} : { endedAt: null }) },
      include: { child: true, _count: { select: { doses: true } } },
      orderBy: [{ child: { firstName: "asc" } }, { createdAt: "desc" }],
    }),
    db.medicineDose.findMany({ where: { settingId: user.settingId, parentInformedAt: null }, include: { child: true, permission: true }, orderBy: { givenAt: "asc" } }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle icon="💊">Medicines</PageTitle>
        <div className="flex gap-2">
          <Link className="btn-secondary" href={showEnded ? "/medicines" : "/medicines?show=all"}>{showEnded ? "Hide ended permissions" : "Show ended permissions"}</Link>
          <Link className="btn-primary" href="/medicines/new">Add permission</Link>
        </div>
      </div>

      {uninformed.length > 0 && (
        <section className="card border-amber-300 bg-amber-50">
          <h2 className="text-lg font-extrabold text-amber-900">Parents still to be told</h2>
          <ul className="mt-2 list-disc pl-5 text-sm">
            {uninformed.map((d) => (
              <li key={d.id}>
                <Link className="text-violet-800 underline" href={`/medicines/${d.permissionId}`}>{d.child.firstName} {d.child.lastName} — {d.permission.medicineName}, {formatDateTime(d.givenAt)}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {permissions.length === 0 ? (
        <p className="card text-gray-700">No medicine permissions. Add one when a parent gives written permission for a medicine.</p>
      ) : (
        <div className="card overflow-x-auto p-0 sm:p-0">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-amber-50"><tr><th className="th">Child</th><th className="th">Medicine</th><th className="th">When to give</th><th className="th">Dates</th><th className="th">Doses</th><th className="th">Status</th></tr></thead>
            <tbody className="divide-y divide-[#f3ebdf]">
              {permissions.map((p) => (
                <tr key={p.id}>
                  <td className="td font-medium">{p.child.firstName} {p.child.lastName}</td>
                  <td className="td"><Link className="text-violet-800 underline" href={`/medicines/${p.id}`}>{p.medicineName}</Link> <span className="text-gray-600">({p.dosage})</span></td>
                  <td className="td">{p.whenToGive}</td>
                  <td className="td">{formatDate(p.startDate)} – {p.endDate ? formatDate(p.endDate) : "ongoing"}</td>
                  <td className="td">{p._count.doses}</td>
                  <td className="td">{p.endedAt ? "Ended" : "Active"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
