import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, localDay } from "@/lib/time";
import { ageInMonths } from "@/lib/eyfs";
import { PrintButton } from "@/components/PrintButton";
import { markCheckShared } from "../../actions";

export default async function CheckPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const c = await db.progressCheck.findFirst({ where: { id, settingId: user.settingId }, include: { child: true, recordedBy: true } });
  if (!c) notFound();
  const today = localDay();
  const sections: [string, string][] = [
    ["Personal, social and emotional development", c.psed],
    ["Communication and language", c.cl],
    ["Physical development", c.pd],
    ["Strengths", c.strengths],
    ["Areas where progress is less than expected, and support planned", c.support],
  ];
  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link className="text-violet-800 underline" href={`/development/${c.childId}`}>← {c.child.firstName}&apos;s development</Link>
        <PrintButton />
      </div>
      <section className="card">
        <h1 className="text-2xl font-extrabold">Progress check at age two</h1>
        <p className="mb-4 text-sm text-gray-700">
          {c.child.firstName} {c.child.lastName} · born {formatDate(c.child.dateOfBirth)} · {ageInMonths(c.child.dateOfBirth, c.completedOn)} months at the check ·
          completed {formatDate(c.completedOn)} by {c.recordedBy?.name ?? "—"} · {user.setting.name}
        </p>
        <dl className="space-y-4">
          {sections.filter(([, v]) => v).map(([label, value]) => (
            <div key={label}><dt className="font-extrabold">{label}</dt><dd className="whitespace-pre-line text-sm">{value}</dd></div>
          ))}
        </dl>
        <p className="mt-4 text-sm"><strong>Shared with parents:</strong> {c.parentSharedOn ? formatDate(c.parentSharedOn) : "not yet"}</p>
      </section>
      {!c.parentSharedOn && (
        <section className="card no-print">
          <h2 className="mb-3 text-lg font-extrabold">Shared with parents</h2>
          <form action={markCheckShared.bind(null, c.id)} className="flex flex-wrap items-end gap-2">
            <div><label className="label" htmlFor="date">Date shared</label><input className="input" id="date" name="date" type="date" defaultValue={today} max={today} required /></div>
            <button className="btn-primary" type="submit">Record as shared</button>
          </form>
        </section>
      )}
    </div>
  );
}
