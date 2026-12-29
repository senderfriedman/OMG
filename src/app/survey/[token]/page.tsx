import type { Metadata } from "next";
import { db } from "@/lib/db";
import { hashToken } from "@/lib/auth";
import { formatDate } from "@/lib/time";
import { OVERALL_QUESTION, type Question } from "@/lib/feedback";
import { submitSurvey } from "./actions";
import { SurveyForm } from "./SurveyForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Parent feedback", robots: { index: false, follow: false }, referrer: "no-referrer" };

// The page a parent opens from their email. No account needed: the link itself is the key.
export default async function SurveyPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invite = await db.feedbackInvite.findUnique({ where: { tokenHash: hashToken(token) }, include: { round: { include: { setting: { select: { name: true } } } } } });
  const shell = (body: React.ReactNode, title = "Parent feedback") => (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <div className="card space-y-5">
        <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
        {body}
      </div>
    </main>
  );
  if (!invite) return shell(<p className="text-gray-700">This link isn&apos;t valid. Please use the link in your most recent email.</p>);
  const { round } = invite;
  if (invite.used) return shell(<p className="text-gray-700">Feedback has already been sent from this link. Thank you!</p>, round.setting.name);
  if (round.closesAt < new Date()) return shell(<p className="text-gray-700">Sorry, this survey closed on {formatDate(round.closesAt)}.</p>, round.setting.name);
  return shell(
    <>
      <p className="text-lg">We&apos;d love to know what you think.</p>
      {round.intro && <p className="whitespace-pre-line text-gray-700">{round.intro}</p>}
      <SurveyForm action={submitSurvey.bind(null, token)} overall={OVERALL_QUESTION} questions={round.questions as unknown as Question[]} />
    </>,
    round.setting.name,
  );
}
