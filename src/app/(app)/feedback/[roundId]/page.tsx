import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/PageTitle";
import { PrintButton } from "@/components/PrintButton";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/time";
import { OVERALL_QUESTION, overallSummary, summarise, type Answers, type Question } from "@/lib/feedback";
import { retryFailed, saveActionNotes } from "../actions";
import { NotesForm, RetryButton } from "../Forms";
import { Spread, Stars } from "../Stars";

export const dynamic = "force-dynamic";

export default async function RoundPage({ params }: { params: Promise<{ roundId: string }> }) {
  const { roundId } = await params;
  const user = await requireOwner();
  const round = await db.feedbackRound.findFirst({
    where: { id: roundId, settingId: user.settingId },
    include: { responses: { orderBy: { submittedOn: "asc" } }, invites: { select: { email: true, status: true, error: true } } },
  });
  if (!round) notFound();
  const questions = round.questions as unknown as Question[];
  const responses = round.responses.map((r) => ({ answers: r.answers as Answers, name: r.name, overall: r.overall }));
  const overall = overallSummary(responses.map((r) => r.overall));
  const failed = round.invites.filter((i) => i.status !== "SENT");
  const open = round.closesAt > new Date();

  return (
    <div className="space-y-6">
      <Link href="/feedback" className="no-print text-sm font-semibold text-violet-800 underline">← Parent feedback</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle icon="💌">Feedback survey sent {formatDate(round.createdAt)}</PageTitle>
        <PrintButton />
      </div>
      <p className="text-gray-700">
        {responses.length} of {round.invites.length} parents replied · {open ? `open until ${formatDate(round.closesAt)}` : `closed ${formatDate(round.closesAt)}`}
      </p>

      {failed.length > 0 && (
        <section className="card no-print space-y-2 border-red-200">
          <h2 className="text-lg font-extrabold text-red-900">{failed.length} email{failed.length === 1 ? "" : "s"} didn&apos;t go</h2>
          <ul className="list-inside list-disc text-sm text-gray-800">{failed.map((f) => <li key={f.email} className="break-words">{f.email}{f.error && <> · {f.error}</>}</li>)}</ul>
          {open && <RetryButton action={retryFailed.bind(null, round.id)} />}
        </section>
      )}

      <section className="card">
        <h2 className="font-extrabold">1. {OVERALL_QUESTION}</h2>
        <p className="mt-2"><Stars value={overall.average} /></p>
        {overall.count > 0 && <Spread spread={overall.spread} />}
      </section>

      {questions.map((q, i) => {
        const s = summarise(q, responses);
        return (
          <section key={q.id} className="card">
            <h2 className="font-extrabold">{i + 2}. {q.text}</h2>
            <p className="text-sm text-gray-600">{s.count} answer{s.count === 1 ? "" : "s"}</p>
            {s.kind === "RATING" && <><p className="mt-2"><Stars value={s.average} /></p>{s.count > 0 && <Spread spread={s.spread} />}</>}
            {(s.kind === "YES_NO" || s.kind === "CHOICE") && (
              <ul className="mt-2 space-y-1 text-sm">{s.tallies.map((t) => <li key={t.option}><strong>{t.option}</strong>: {t.count}{s.count ? ` (${Math.round((t.count / s.count) * 100)}%)` : ""}</li>)}</ul>
            )}
            {(s.kind === "SHORT" || s.kind === "LONG") && (
              s.texts.length === 0 ? <p className="mt-2 text-sm text-gray-600">No answers.</p> : (
                <ul className="mt-2 space-y-2">{s.texts.map((t, k) => (
                  <li key={k} className="rounded-2xl bg-amber-50 px-4 py-3 text-sm">
                    <p className="whitespace-pre-line break-words">“{t.text}”</p>
                    <p className="mt-1 text-xs text-gray-600">{t.name || "Anonymous"}</p>
                  </li>
                ))}</ul>
              )
            )}
          </section>
        );
      })}

      <section className="card">
        <h2 className="mb-2 text-lg font-extrabold">📝 You said, we did</h2>
        <p className="mb-3 text-sm text-gray-700">Note what you&apos;ve changed because of this feedback. It&apos;s good to share with parents, and to show an inspector.</p>
        <NotesForm action={saveActionNotes.bind(null, round.id)} value={round.actionNotes} />
      </section>
    </div>
  );
}
