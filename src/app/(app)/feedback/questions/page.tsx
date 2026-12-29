import Link from "next/link";
import { PageTitle } from "@/components/PageTitle";
import { SubmitButton } from "@/components/SubmitButton";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { KIND_LABELS, MAX_QUESTIONS, OVERALL_QUESTION, STARTER_QUESTIONS } from "@/lib/feedback";
import { addQuestion, addStarterQuestions, deleteQuestion, moveQuestion, updateQuestion } from "../actions";
import { QuestionForm } from "../Forms";

export const dynamic = "force-dynamic";

export default async function QuestionsPage() {
  const user = await requireOwner();
  const questions = await db.feedbackQuestion.findMany({ where: { settingId: user.settingId }, orderBy: { sortOrder: "asc" } });
  return (
    <div className="space-y-6">
      <Link href="/feedback" className="text-sm font-semibold text-violet-800 underline">← Parent feedback</Link>
      <PageTitle icon="✏️">Your survey questions</PageTitle>
      <p className="max-w-3xl text-gray-700">Ask parents anything you like. Changes apply to the next survey you send; past results keep the questions they were sent with.</p>

      <section className="card">
        <p className="text-sm font-bold text-gray-600">Question 1 (always asked)</p>
        <p className="mt-1 font-semibold">{OVERALL_QUESTION}</p>
        <p className="mt-1 text-sm text-gray-700">Star rating (1 to 5). Every OMG setting asks this, so you can see how you&apos;re doing over time.</p>
      </section>

      {questions.length === 0 && (
        <section className="card space-y-3">
          <h2 className="text-lg font-extrabold">Start with our suggestions?</h2>
          <ul className="list-inside list-disc text-sm text-gray-700">{STARTER_QUESTIONS.map((q) => <li key={q.text}>{q.text}</li>)}</ul>
          <form action={addStarterQuestions}><SubmitButton>Use these questions</SubmitButton></form>
          <p className="text-sm text-gray-700">You can change or remove any of them afterwards, or write your own below.</p>
        </section>
      )}

      {questions.map((q, i) => (
        <section key={q.id} className="card space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold">Question {i + 2} <span className="font-normal text-gray-600">· {KIND_LABELS[q.kind]}{q.required ? " · must answer" : ""}</span></h2>
            <div className="flex flex-wrap gap-2">
              {i > 0 && <form action={moveQuestion.bind(null, q.id, -1)}><SubmitButton className="btn-secondary min-h-9 px-3">↑ Up<span className="sr-only">: {q.text}</span></SubmitButton></form>}
              {i < questions.length - 1 && <form action={moveQuestion.bind(null, q.id, 1)}><SubmitButton className="btn-secondary min-h-9 px-3">↓ Down<span className="sr-only">: {q.text}</span></SubmitButton></form>}
              <form action={deleteQuestion.bind(null, q.id)}><SubmitButton className="btn-danger min-h-9 px-3">Remove<span className="sr-only">: {q.text}</span></SubmitButton></form>
            </div>
          </div>
          <QuestionForm action={updateQuestion.bind(null, q.id)} values={q} submitLabel="Save" idPrefix={`q${i}`} />
        </section>
      ))}

      {questions.length < MAX_QUESTIONS && (
        <section className="card space-y-3">
          <h2 className="text-lg font-extrabold">➕ Add a question</h2>
          <QuestionForm key={questions.length} action={addQuestion} submitLabel="Add question" idPrefix="new" />
        </section>
      )}
    </div>
  );
}
