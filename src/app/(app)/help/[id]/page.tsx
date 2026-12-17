import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/time";
import { STATUS_CLASS, STATUS_LABEL, TYPE_LABEL } from "@/lib/support";
import { CaseThread } from "@/components/support/CaseThread";
import { ReplyForm } from "@/components/support/ReplyForm";
import { SubmitButton } from "@/components/SubmitButton";
import { closeOwnCase, replyToCase } from "../actions";

export const dynamic = "force-dynamic";

export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const c = await db.supportCase.findFirst({
    where: { id, settingId: user.settingId },
    include: { messages: { orderBy: { createdAt: "asc" } }, createdBy: true },
  });
  if (!c) notFound();
  const closed = c.status === "CLOSED";

  return (
    <div className="max-w-3xl space-y-6">
      <div className="card">
        <Link className="text-violet-800 underline" href="/help">← Help and support</Link>
        <h1 className="mt-3 break-words text-2xl font-extrabold">#{c.number} {c.subject}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <span className={`pill ${STATUS_CLASS[c.status]}`}>{STATUS_LABEL[c.status]}</span>
          <span className="pill bg-white text-gray-700 ring-1 ring-gray-200">{TYPE_LABEL[c.type]}</span>
          <span className="text-gray-600">Opened {formatDateTime(c.createdAt)}{c.createdBy ? ` by ${c.createdBy.name}` : ""}</span>
        </div>
      </div>

      <CaseThread messages={c.messages} />

      <section className="card space-y-4">
        <ReplyForm
          key={`${c.status}-${c.messages.length}`}
          action={replyToCase.bind(null, c.id)}
          label={closed ? "Reply to open this case again" : "Add a reply"}
        />
        {!closed && (
          <form action={closeOwnCase.bind(null, c.id)} className="border-t border-[#f3ebdf] pt-4">
            <p className="mb-2 text-sm text-gray-700">Sorted? You can close the case yourself.</p>
            <SubmitButton className="btn-secondary">Close case</SubmitButton>
          </form>
        )}
      </section>
    </div>
  );
}
