"use client";
import type { DaySession, EyfsArea } from "@prisma/client";
import { SESSIONS } from "@/lib/sessions";
import { useActionForm } from "@/components/useActionForm";
import type { FormState } from "./actions";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";
import { AreaCheckboxes } from "@/components/AreaCheckboxes";

type Values = { day: string; session?: DaySession; time?: string; title?: string; details?: string; areas?: EyfsArea[] };

export function ActivityForm({ action, values, submitLabel }: { action: (s: FormState, d: FormData) => Promise<FormState>; values: Values; submitLabel: string }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {});
  return (
    <form action={formAction} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormError message={state.error} /></div>
      <div><label className="label" htmlFor="day">Day</label><input className="input" id="day" name="day" type="date" defaultValue={values.day} required /></div>
      <fieldset>
        <legend className="label">Part of the day</legend>
        <div className="flex flex-wrap gap-2">
          {SESSIONS.map((x) => (
            <label key={x.key} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-2 border-gray-200 bg-white px-4 font-semibold has-[:checked]:border-violet-500 has-[:checked]:bg-violet-50">
              <input type="radio" name="session" value={x.key} defaultChecked={(values.session ?? "MORNING") === x.key} required />
              <span aria-hidden="true">{x.icon}</span> {x.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="sm:col-span-2 sm:max-w-xs"><label className="label" htmlFor="time">Time (optional)</label><input className="input" id="time" name="time" type="time" defaultValue={values.time} /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="title">Activity</label><input className="input" id="title" name="title" defaultValue={values.title} placeholder="e.g. Leaf printing in the garden" required /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="details">Details (optional)</label><textarea className="input" id="details" name="details" rows={3} defaultValue={values.details} placeholder="Resources, what the children will do, who it's for" /></div>
      <div className="sm:col-span-2"><AreaCheckboxes idPrefix="act" selected={values.areas} legend="Areas of learning (optional)" /></div>
      <div className="sm:col-span-2"><SubmitButton pending={pending}>{submitLabel}</SubmitButton></div>
    </form>
  );
}
