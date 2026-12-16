import Link from "next/link";
import { PageTitle } from "@/components/PageTitle";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/time";
import { ofstedDeadline } from "./deadline";

export const dynamic = "force-dynamic";

export default async function AccidentsPage() {
  const user = await requireUser();
  const accidents = await db.accident.findMany({ where: { settingId: user.settingId }, include: { child: true }, orderBy: { occurredAt: "desc" }, take: 200 });
  const now = new Date();
  const todo = accidents.filter((a) => !a.parentInformedAt || (a.serious && (!a.ofstedNotifiedAt || !a.agencyNotifiedAt)));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle icon="🩹">Accidents and injuries</PageTitle>
        <Link className="btn-primary" href="/accidents/new">Record accident or injury</Link>
      </div>

      {todo.length > 0 && (
        <section className="card border-amber-300 bg-amber-50">
          <h2 className="text-lg font-extrabold text-amber-900">Still to do</h2>
          <ul className="mt-2 list-disc pl-5 text-sm">
            {todo.map((a) => {
              const items = [
                !a.parentInformedAt && "tell the parent",
                a.serious && !a.ofstedNotifiedAt && `notify Ofsted by ${formatDate(ofstedDeadline(a.occurredAt))}${ofstedDeadline(a.occurredAt) < now ? " (OVERDUE)" : ""}`,
                a.serious && !a.agencyNotifiedAt && "notify the local child protection agency",
              ].filter(Boolean);
              return (
                <li key={a.id}>
                  <Link className="text-violet-800 underline" href={`/accidents/${a.id}`}>{a.child.firstName} {a.child.lastName}, {formatDateTime(a.occurredAt)}</Link>: {items.join("; ")}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {accidents.length === 0 ? (
        <p className="card text-gray-700">No accidents or injuries recorded.</p>
      ) : (
        <div className="card overflow-x-auto p-0 sm:p-0">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-amber-50"><tr><th className="th">When</th><th className="th">Child</th><th className="th">Injury</th><th className="th">Parent informed</th><th className="th">Serious</th></tr></thead>
            <tbody className="divide-y divide-[#f3ebdf]">
              {accidents.map((a) => (
                <tr key={a.id}>
                  <td className="td"><Link className="text-violet-800 underline" href={`/accidents/${a.id}`}>{formatDateTime(a.occurredAt)}</Link></td>
                  <td className="td font-medium">{a.child.firstName} {a.child.lastName}</td>
                  <td className="td">{a.injury}</td>
                  <td className="td">{a.parentInformedAt ? "Yes" : <span className="font-extrabold text-amber-800">Not yet</span>}</td>
                  <td className="td">{a.serious ? (a.ofstedNotifiedAt ? "Yes — Ofsted notified" : "Yes") : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
