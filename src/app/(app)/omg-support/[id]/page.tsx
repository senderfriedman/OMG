import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/time";
import { STATUS_CLASS, STATUS_LABEL, TYPE_LABEL, requireSupportTeam } from "@/lib/support";
import { CaseThread } from "@/components/support/CaseThread";
import { ReplyForm } from "@/components/support/ReplyForm";
import { supportUpdate } from "../actions";

export const dynamic = "force-dynamic";

export default async function SupportTeamCasePage({ params }: { params: Promise<{ id: string }> }) {
  await requireSupportTeam();
  const { id } = await params;
  const c = await db.supportCase.findUnique({
    where: { id },
    include: { setting: true, createdBy: true, messages: { orderBy: { createdAt: "asc" } } },
  });
  if (!c) notFound();

  return (
    <div className="max-w-3xl space-y-6">
      <div className="card">
        <Link className="text-violet-800 underline" href="/omg-support">← All cases</Link>
        <h1 className="mt-3 break-words text-2xl font-extrabold">#{c.number} {c.subject}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <span className={`pill ${STATUS_CLASS[c.status]}`}>{STATUS_LABEL[c.status]}</span>
          <span className="pill bg-white text-gray-700 ring-1 ring-gray-200">{TYPE_LABEL[c.type]}</span>
        </div>
        <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          <div><dt className="inline font-bold">Setting: </dt><dd className="inline">{c.setting.name}</dd></div>
          <div><dt className="inline font-bold">Phone: </dt><dd className="inline">{c.setting.phone}</dd></div>
          <div><dt className="inline font-bold">Opened by: </dt><dd className="inline">{c.createdBy ? `${c.createdBy.name} (${c.createdBy.email})` : "Removed user"}</dd></div>
          <div><dt className="inline font-bold">Opened: </dt><dd className="inline">{formatDateTime(c.createdAt)}</dd></div>
        </dl>
      </div>

      <CaseThread messages={c.messages} />

      <section className="card">
        <ReplyForm
          key={`${c.status}-${c.messages.length}`}
          action={supportUpdate.bind(null, c.id)}
          label="Reply to the setting (optional)"
          hint="The setting sees your reply on their Help and support page."
          currentStatus={c.status}
          statusOptions={(["OPEN", "IN_PROGRESS", "CLOSED"] as const).map((s) => ({ value: s, label: STATUS_LABEL[s] }))}
        />
      </section>
    </div>
  );
}
