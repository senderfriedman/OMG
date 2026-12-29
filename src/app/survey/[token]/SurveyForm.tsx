"use client";
import { useActionForm } from "@/components/useActionForm";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";
import type { Question } from "@/lib/feedback";
import type { SurveyState } from "./actions";

function StarPicker({ name, legend, required }: { name: string; legend: string; required: boolean }) {
  return (
    <fieldset>
      <legend className="font-bold">{legend}{required && <span className="text-red-700"> *</span>}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer">
            <input type="radio" name={name} value={n} required={required} className="peer sr-only" />
            <span className="flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full border-2 border-gray-200 bg-white px-3 font-bold peer-checked:border-amber-500 peer-checked:bg-amber-100 peer-focus-visible:ring-4 peer-focus-visible:ring-violet-300">
              {n} <span aria-hidden="true" className="text-amber-500">★</span><span className="sr-only">{n === 1 ? "star" : "stars"}</span>
            </span>
          </label>
        ))}
      </div>
      <p className="mt-1 text-xs text-gray-600">1 is poor, 5 is excellent.</p>
    </fieldset>
  );
}

function Options({ name, legend, options, required }: { name: string; legend: string; options: string[]; required: boolean }) {
  return (
    <fieldset>
      <legend className="font-bold">{legend}{required && <span className="text-red-700"> *</span>}</legend>
      <div className="mt-2 space-y-2">
        {options.map((o) => (
          <label key={o} className="flex items-center gap-2"><input type="radio" name={name} value={o} required={required} className="h-5 w-5" />{o}</label>
        ))}
      </div>
    </fieldset>
  );
}

export function SurveyForm({ action, overall, questions }: { action: (s: SurveyState, d: FormData) => Promise<SurveyState>; overall: string; questions: Question[] }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {} as SurveyState);
  if (state.done) {
    return (
      <div role="status" className="rounded-3xl border border-lime-200 bg-lime-50 p-6 text-center">
        <p className="text-4xl" aria-hidden="true">💛</p>
        <h2 className="mt-2 text-xl font-extrabold">Thank you!</h2>
        <p className="mt-1 text-gray-700">Your feedback has been sent. You can close this page.</p>
      </div>
    );
  }
  return (
    <form action={formAction} onSubmit={onSubmit} className="space-y-7">
      <p className="text-sm text-gray-600">Questions marked <span className="text-red-700">*</span> need an answer.</p>
      <StarPicker name="overall" legend={`1. ${overall}`} required />
      {questions.map((q, i) => {
        const legend = `${i + 2}. ${q.text}`, name = `q_${q.id}`;
        if (q.kind === "RATING") return <StarPicker key={q.id} name={name} legend={legend} required={q.required} />;
        if (q.kind === "YES_NO") return <Options key={q.id} name={name} legend={legend} options={["Yes", "No"]} required={q.required} />;
        if (q.kind === "CHOICE") return <Options key={q.id} name={name} legend={legend} options={q.options} required={q.required} />;
        return (
          <div key={q.id}>
            <label className="font-bold" htmlFor={name}>{legend}{q.required && <span className="text-red-700"> *</span>}</label>
            {q.kind === "SHORT"
              ? <input className="input mt-2" id={name} name={name} maxLength={200} required={q.required} />
              : <textarea className="input mt-2" id={name} name={name} rows={4} maxLength={2000} required={q.required} />}
          </div>
        );
      })}
      <div className="rounded-2xl bg-amber-50 p-4">
        <label className="font-bold" htmlFor="name">Your name (optional)</label>
        <input className="input mt-2" id="name" name="name" maxLength={80} autoComplete="name" />
        <p className="mt-1 text-sm text-gray-700">Leave this blank to stay anonymous.</p>
      </div>
      <FormError message={state.error} />
      <SubmitButton pending={pending}>Send feedback</SubmitButton>
    </form>
  );
}
