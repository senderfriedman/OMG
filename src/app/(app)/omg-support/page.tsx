import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { PageTitle } from "@/components/PageTitle";
import { TeamTabs } from "@/components/support/TeamTabs";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/time";
import { STATUS_CLASS, STATUS_LABEL, TYPE_LABEL, requireSupportTeam } from "@/lib/support";

export const dynamic = "force-dynamic";

const FILTERS = [
  { key: "active", label: "Open and in progress" },
  { key: "closed", label: "Closed" },
  { key: "all", label: "All" },
] as const;

// OMG team: every setting's support cases.
export default async function SupportTeamPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  await requireSupportTeam();
  const requested = (await searchParams).show;
  const show = FILTERS.find((f) => f.key === requested)?.key ?? "active";
  const where: Prisma.SupportCaseWhereInput =
    show === "active" ? { status: { not: "CLOSED" } } : show === "closed" ? { status: "CLOSED" } : {};
  const cases = await db.supportCase.findMany({
    where,
    include: { setting: true, messages: { orderBy: { createdAt: "desc" }, take: 1 } },
    orderBy: { updatedAt: "desc" },
    take: 300,
  });

  return (
    <div className="space-y-6">
      <PageTitle icon="🛟">OMG team</PageTitle>
      <TeamTabs current="cases" />
      <nav aria-label="Filter cases" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link key={f.key} href={`/omg-support?show=${f.key}`} aria-current={show === f.key ? "page" : undefined}
            className={show === f.key ? "btn-primary min-h-9 px-4" : "btn-secondary min-h-9 px-4"}>{f.label}</Link>
        ))}
      </nav>
      {cases.length === 0 ? (
        <p className="card text-gray-700">No cases.</p>
      ) : (
        <div className="card overflow-x-auto p-0 sm:p-0">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-amber-50"><tr><th className="th">Case</th><th className="th">Setting</th><th className="th">Type</th><th className="th">Status</th><th className="th">Updated</th></tr></thead>
            <tbody className="divide-y divide-[#f3ebdf]">
              {cases.map((c) => {
                const waiting = c.status !== "CLOSED" && c.messages[0] && !c.messages[0].fromSupport;
                return (
                  <tr key={c.id}>
                    <td className="td">
                      <Link className="break-words font-bold text-violet-800 underline" href={`/omg-support/${c.id}`}>#{c.number} {c.subject}</Link>
                      {waiting && <span className="pill ml-2 bg-rose-100 text-rose-900">Waiting for us</span>}
                    </td>
                    <td className="td">{c.setting.name}</td>
                    <td className="td">{TYPE_LABEL[c.type]}</td>
                    <td className="td"><span className={`pill ${STATUS_CLASS[c.status]}`}>{STATUS_LABEL[c.status]}</span></td>
                    <td className="td whitespace-nowrap">{formatDateTime(c.updatedAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
