"use client";
import { useState } from "react";
import { useActionForm } from "@/components/useActionForm";
import { SubmitButton } from "@/components/SubmitButton";
import { FormError } from "@/components/FormError";
import type { State } from "./actions";

type Action = (s: State, d: FormData) => Promise<State>;
const Ok = ({ state }: { state: State }) => (state.ok ? <p role="status" className="text-sm font-bold text-lime-800">{state.ok}</p> : null);

export function SendButton({ action, count }: { action: () => Promise<State>; count: number }) {
  const { state, formAction, onSubmit, pending } = useActionForm(async () => action(), {} as State);
  return (
    <form action={formAction} onSubmit={(e) => { if (!confirm(`Email the survey to ${count} parent${count === 1 ? "" : "s"} now?`)) { e.preventDefault(); return; } onSubmit(e); }} className="space-y-2">
      <FormError message={state.error} />
      <SubmitButton pending={pending}>📨 Send the survey now</SubmitButton>
      <Ok state={state} />
    </form>
  );
}

export function RetryButton({ action }: { action: () => Promise<State> }) {
  const { state, formAction, onSubmit, pending } = useActionForm(async () => action(), {} as State);
  return (
    <form action={formAction} onSubmit={onSubmit} className="space-y-2">
      <FormError message={state.error} />
      <SubmitButton pending={pending} className="btn-secondary">Try the failed emails again</SubmitButton>
      <Ok state={state} />
    </form>
  );
}

export function ScheduleForm({ action, values, nextTerm }: { action: Action; values: { schedule: string; yearlyOn: string; intro: string }; nextTerm: string }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {} as State);
  const [schedule, setSchedule] = useState(values.schedule);
  const year = new Date().getFullYear();
  return (
    <form action={formAction} onSubmit={onSubmit} className="space-y-4">
      <FormError message={state.error} />
      <fieldset>
        <legend className="label">When should it go to parents?</legend>
        <div className="mt-1 space-y-2">
          {[
            ["MANUAL", "Only when I send it"],
            ["TERMLY", "Once a term, 4 weeks after each term starts"],
            ["YEARLY", "Once a year, on a date I choose"],
          ].map(([v, l]) => (
            <label key={v} className="flex items-center gap-2"><input type="radio" name="schedule" value={v} checked={schedule === v} onChange={() => setSchedule(v)} className="h-5 w-5" />{l}</label>
          ))}
        </div>
        {schedule === "TERMLY" && nextTerm && <p className="mt-2 text-sm text-gray-700">{nextTerm}</p>}
      </fieldset>
      {schedule === "YEARLY" && (
        <div className="max-w-xs">
          <label className="label" htmlFor="yearlyOn">Send every year on</label>
          <input className="input" id="yearlyOn" name="yearlyOn" type="date" defaultValue={values.yearlyOn ? `${year}-${values.yearlyOn}` : ""} required />
          <p className="mt-1 text-xs text-gray-600">Only the day and month are used.</p>
        </div>
      )}
      <div>
        <label className="label" htmlFor="intro">Your message to parents (optional)</label>
        <textarea className="input" id="intro" name="intro" rows={3} maxLength={600} defaultValue={values.intro} placeholder="e.g. Thank you for being part of our setting. We'd love to hear how we're doing." />
        <p className="mt-1 text-xs text-gray-600">Shown at the top of the email and the survey.</p>
      </div>
      <SubmitButton pending={pending} className="btn-secondary">Save</SubmitButton>
      <Ok state={state} />
    </form>
  );
}

export function NotesForm({ action, value }: { action: Action; value: string }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {} as State);
  return (
    <form action={formAction} onSubmit={onSubmit} className="space-y-3">
      <FormError message={state.error} />
      <label className="label" htmlFor="actionNotes">What you&apos;ve done about this feedback</label>
      <textarea className="input" id="actionNotes" name="actionNotes" rows={4} defaultValue={value} placeholder="e.g. Parents asked for more photos, so we now share a weekly photo update." />
      <SubmitButton pending={pending} className="btn-secondary no-print">Save</SubmitButton>
      <Ok state={state} />
    </form>
  );
}

const KINDS: [string, string][] = [["RATING", "Star rating (1 to 5)"], ["YES_NO", "Yes or no"], ["CHOICE", "Choose one option"], ["SHORT", "Short answer"], ["LONG", "Longer answer"]];

export function QuestionForm({ action, values, submitLabel, idPrefix }: {
  action: Action; values?: { text: string; kind: string; options: string[]; required: boolean }; submitLabel: string; idPrefix: string;
}) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {} as State);
  const [kind, setKind] = useState(values?.kind ?? "RATING");
  return (
    <form action={formAction} onSubmit={onSubmit} className="space-y-3">
      <FormError message={state.error} />
      <div>
        <label className="label" htmlFor={`${idPrefix}-text`}>Question</label>
        <input className="input" id={`${idPrefix}-text`} name="text" maxLength={200} defaultValue={values?.text} required />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor={`${idPrefix}-kind`}>Type of answer</label>
          <select className="input" id={`${idPrefix}-kind`} name="kind" value={kind} onChange={(e) => setKind(e.target.value)}>
            {KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <label className="flex items-center gap-2 self-end pb-2"><input type="checkbox" name="required" defaultChecked={values?.required} className="h-5 w-5" />Parents must answer</label>
      </div>
      {kind === "CHOICE" && (
        <div>
          <label className="label" htmlFor={`${idPrefix}-options`}>Options, one per line</label>
          <textarea className="input" id={`${idPrefix}-options`} name="options" rows={4} defaultValue={values?.options.join("\n")} />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton pending={pending} className="btn-secondary">{submitLabel}</SubmitButton>
        <Ok state={state} />
      </div>
    </form>
  );
}
