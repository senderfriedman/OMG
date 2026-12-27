"use client";
import { useActionForm } from "@/components/useActionForm";
import type { FormState } from "../actions";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";
import { MEALS } from "../meals";

export function MenuForm({ action, values }: { action: (s: FormState, d: FormData) => Promise<FormState>; values: Record<string, string | boolean> }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {});
  return (
    <form action={formAction} onSubmit={onSubmit} className="grid gap-4">
      <FormError message={state.error} />
      {MEALS.map((m) => (
        <div key={m.key}><label className="label" htmlFor={m.key}>{m.icon} {m.label}</label><input className="input" id={m.key} name={m.key} maxLength={150} defaultValue={String(values[m.key] ?? "")} /></div>
      ))}
      <div><label className="label" htmlFor="notes">Notes (optional)</label><textarea className="input" id="notes" name="notes" rows={2} defaultValue={String(values.notes ?? "")} maxLength={300} placeholder="e.g. Ava: nut-free pesto" /></div>
      <div><SubmitButton pending={pending}>Save for this day</SubmitButton></div>
    </form>
  );
}
