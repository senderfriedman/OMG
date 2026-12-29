import Link from "next/link";
import { PageTitle } from "@/components/PageTitle";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, localDay } from "@/lib/time";
import { emailConfigured } from "@/lib/email";
import { TERM_SEND_AFTER_DAYS } from "@/lib/feedback";
import { settingRating, surveyRecipients } from "@/lib/feedback-send";
import { saveSurveySettings, sendNow } from "./actions";
import { ScheduleForm, SendButton } from "./Forms";
import { Stars } from "./Stars";

export const dynamic = "force-dynamic";

export default async function FeedbackPage() {
  const user = await requireOwner();
  const s = user.setting;
  const [rounds, recipients, questionCount, rating, terms] = await Promise.all([
    db.feedbackRound.findMany({
      where: { settingId: s.id }, orderBy: { createdAt: "desc" },
      include: { _count: { select: { invites: true, responses: true } }, responses: { select: { overall: true } } },
    }),
    surveyRecipients(s.id),
    db.feedbackQuestion.count({ where: { settingId: s.id } }),
    settingRating(s.id),
    db.term.findMany({ orderBy: { startDate: "asc" } }),
  ]);
  const today = localDay();
  const next = terms
    .map((t) => ({ name: t.name, on: new Date(t.startDate.getTime() + TERM_SEND_AFTER_DAYS * 86_400_000) }))
    .find((t) => t.on.toISOString().slice(0, 10) >= today);
  const nextTerm = next ? `Next: ${next.name}, on ${formatDate(next.on)}.` : "";

  return (
    <div className="space-y-6">
      <PageTitle icon="💌">Parent feedback</PageTitle>
      <p className="max-w-3xl text-gray-700">Ask parents what they think of your setting. They get an email with a link, answer your questions and can add their name or stay anonymous. Only you can see the answers.</p>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card space-y-3">
          <h2 className="text-lg font-extrabold">⭐ Your rating from parents</h2>
          <p className="text-2xl"><Stars value={rating.average} /></p>
          <p className="text-sm text-gray-700">From {rating.count} response{rating.count === 1 ? "" : "s"} in the last 12 months, to “Overall, how happy are you with your child&apos;s care?”. OMG sees this rating, but not parents&apos; answers.</p>
        </section>

        <section className="card space-y-3">
          <h2 className="text-lg font-extrabold">📨 Send the survey</h2>
          {!emailConfigured() ? (
            <p className="text-sm font-bold text-red-800">Email isn&apos;t switched on yet. Please contact OMG.</p>
          ) : recipients.length === 0 ? (
            <p className="text-sm text-gray-700">No parents or carers have an email address yet. Add them on each child&apos;s profile.</p>
          ) : (
            <>
              <p className="text-sm text-gray-700">
                It goes to {recipients.length} parent{recipients.length === 1 ? "" : "s"} and carer{recipients.length === 1 ? "" : "s"} with an email address, once to each address, and stays open for 3 weeks.
                You have {questionCount} question{questionCount === 1 ? "" : "s"} of your own, plus the overall rating.
              </p>
              <details className="text-sm"><summary className="cursor-pointer font-semibold text-violet-800">Who it goes to</summary>
                <ul className="mt-2 list-inside list-disc break-words text-gray-700">{recipients.map((r) => <li key={r.email}>{r.name} · {r.email}</li>)}</ul>
              </details>
              <SendButton action={sendNow} count={recipients.length} />
            </>
          )}
          <p className="text-sm text-gray-700">
            Parents see it as from <strong>{s.name}</strong>.{" "}
            {s.email ? <>Their replies go to <strong className="break-all">{s.email}</strong>.</> : <>Add an email for parents so they can reply.</>}{" "}
            <Link className="text-violet-800 underline" href="/setting">Change in Settings</Link>
          </p>
          <Link className="btn-secondary" href="/feedback/questions">✏️ Choose your questions</Link>
        </section>
      </div>

      <section className="card space-y-3">
        <h2 className="text-lg font-extrabold">🗓️ When it&apos;s sent</h2>
        <ScheduleForm action={saveSurveySettings} values={{ schedule: s.feedbackSchedule, yearlyOn: s.feedbackYearlyOn, intro: s.feedbackIntro }} nextTerm={nextTerm} />
      </section>

      <section className="card">
        <h2 className="mb-2 text-lg font-extrabold">Past surveys</h2>
        {rounds.length === 0 ? <p className="text-gray-700">None yet.</p> : (
          <ul className="divide-y divide-gray-100">
            {rounds.map((r) => {
              const avg = r.responses.length ? Math.round((r.responses.reduce((a, x) => a + x.overall, 0) / r.responses.length) * 10) / 10 : null;
              const open = r.closesAt > new Date();
              return (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0 text-sm">
                    <p className="font-bold">
                      <Link className="text-violet-800 underline" href={`/feedback/${r.id}`}>Sent {formatDate(r.createdAt)}</Link>{" "}
                      <span className={`pill ${open ? "bg-lime-100 text-lime-900" : "bg-gray-100 text-gray-700"}`}>{open ? `Open until ${formatDate(r.closesAt)}` : "Closed"}</span>
                    </p>
                    <p className="text-gray-700">{r._count.responses} of {r._count.invites} replied{r.scheduleKey ? " · sent automatically" : r.sentByName ? ` · sent by ${r.sentByName}` : ""}</p>
                  </div>
                  <Stars value={avg} />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
