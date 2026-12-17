"use client";
import type { EyfsArea } from "@prisma/client";
import { useActionForm } from "@/components/useActionForm";
import type { FormState } from "./actions";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";
import { AreaCheckboxes } from "@/components/AreaCheckboxes";

type Values = { day: string; time?: string; title?: string; details?: string; areas?: EyfsArea[] };

export function ActivityForm({ action, values, submitLabel }: { action: (s: FormState, d: FormData) => Promise<FormState>; values: Values; submitLabel: string }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {});
  return (
    <form action={formAction} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormError message={state.error} /></div>
      <div><label className="label" htmlFor="day">Day</label><input className="input" id="day" name="day" type="date" defaultValue={values.day} required /></div>
      <div><label className="label" htmlFor="time">Time (optional)</label><input className="input" id="time" name="time" type="time" defaultValue={values.time} /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="title">Activity</label><input className="input" id="title" name="title" defaultValue={values.title} placeholder="e.g. Leaf printing in the garden" required /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="details">Details (optional)</label><textarea className="input" id="details" name="details" rows={3} defaultValue={values.details} placeholder="Resources, what the children will do, who it's for" /></div>
      <div className="sm:col-span-2"><AreaCheckboxes idPrefix="act" selected={values.areas} legend="Areas of learning (optional)" /></div>
      <div className="sm:col-span-2"><SubmitButton pending={pending}>{submitLabel}</SubmitButton></div>
    </form>
  );
}
