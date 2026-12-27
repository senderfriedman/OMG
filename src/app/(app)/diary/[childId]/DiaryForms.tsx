"use client";
import { startTransition, type FormEvent } from "react";
import { useActionForm } from "@/components/useActionForm";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";
import type { DiaryState } from "../actions";

type Action = (s: DiaryState, d: FormData) => Promise<DiaryState>;
const AMOUNTS = [["ALL", "All"], ["MOST", "Most"], ["SOME", "Some"], ["NONE", "None"]] as const;

/** One planned food with quick "how much" buttons. */
export function QuickMeal({ action, meal, mealLabel, food, current }: { action: Action; meal: string; mealLabel: string; food: string; current?: string }) {
  const { state, formAction, pending } = useActionForm(action, {} as DiaryState);
  // Include the button that was pressed (its amount) in what is sent.
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => formAction(data));
  };
  return (
    <form action={formAction} onSubmit={onSubmit} className="py-3">
      <input type="hidden" name="meal" value={meal} />
      <input type="hidden" name="food" value={food} />
      <fieldset>
        <legend className="mb-2 break-words"><span className="font-extrabold">{mealLabel}:</span> {food}</legend>
        <div className="flex flex-wrap gap-2">
          {AMOUNTS.map(([v, l]) => (
            <button key={v} type="submit" name="amount" value={v} disabled={pending} aria-pressed={current === v}
              className={`btn min-h-10 border-2 px-4 ${current === v ? "border-violet-700 bg-violet-600 text-white" : "border-[#e6dccb] bg-white"}`}>
              {l}<span className="sr-only"> of the {mealLabel.toLowerCase()}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <FormError message={state.error} />
    </form>
  );
}

export function OtherMeal({ action, meals }: { action: Action; meals: { value: string; label: string }[] }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {} as DiaryState);
  return (
    <form key={state.ok} action={formAction} onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-[11rem_1fr_9rem_auto] sm:items-end">
      <div className="sm:col-span-4"><FormError message={state.error} /></div>
      <div><label className="label" htmlFor="om-meal">Meal</label>
        <select className="input" id="om-meal" name="meal" defaultValue="DINNER">{meals.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</select></div>
      <div><label className="label" htmlFor="om-food">Food</label><input className="input" id="om-food" name="food" maxLength={120} required placeholder="e.g. Packed lunch from home" /></div>
      <div><label className="label" htmlFor="om-amount">How much</label>
        <select className="input" id="om-amount" name="amount" defaultValue="ALL">{AMOUNTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      <SubmitButton pending={pending}>Add</SubmitButton>
    </form>
  );
}

/** "Fell asleep" or "Woke up", with an optional time (blank = now). */
export function SleepForm({ action, label, id }: { action: Action; label: string; id: string }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {} as DiaryState);
  return (
    <form key={state.ok} action={formAction} onSubmit={onSubmit} className="flex flex-wrap items-end gap-2">
      <div className="w-full"><FormError message={state.error} /></div>
      <div>
        <label className="label" htmlFor={id}>Time</label>
        <input className="input w-32" id={id} name="time" type="time" aria-describedby={`${id}-hint`} />
        <span id={`${id}-hint`} className="sr-only">Leave blank to use the current time</span>
      </div>
      <SubmitButton pending={pending}>{label}</SubmitButton>
    </form>
  );
}

export function BottleForm({ action }: { action: Action }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {} as DiaryState);
  return (
    <form key={state.ok} action={formAction} onSubmit={onSubmit} className="flex flex-wrap items-end gap-2">
      <div className="w-full"><FormError message={state.error} /></div>
      <div>
        <label className="label" htmlFor="bottle-time">Time</label>
        <input className="input w-32" id="bottle-time" name="time" type="time" aria-describedby="bottle-time-hint" />
        <span id="bottle-time-hint" className="sr-only">Leave blank to use the current time</span>
      </div>
      <div>
        <label className="label" htmlFor="bottle-ml">Amount (ml)</label>
        <input className="input w-28" id="bottle-ml" name="ml" type="number" inputMode="numeric" min={1} max={500} step={1} required />
      </div>
      <SubmitButton pending={pending}>Add bottle</SubmitButton>
    </form>
  );
}

export function NoteForm({ action, value }: { action: Action; value: string }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {} as DiaryState);
  return (
    <form action={formAction} onSubmit={onSubmit} className="space-y-2">
      <FormError message={state.error} />
      {state.ok && !state.error && <p role="status" className="text-sm font-bold text-lime-800">Notes saved.</p>}
      <label className="label" htmlFor="note">Notes for parents</label>
      <p id="note-hint" className="text-sm text-gray-600">Up to 300 characters. Included in the text, so keep it friendly and avoid private details.</p>
      <textarea className="input min-h-24" id="note" name="note" maxLength={300} defaultValue={value} aria-describedby="note-hint"
        placeholder="e.g. Loved the sand tray today and sang all the way to the park!" />
      <SubmitButton pending={pending}>Save notes</SubmitButton>
    </form>
  );
}
