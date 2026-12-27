"use client";
import { useActionForm } from "@/components/useActionForm";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";
import { MEALS } from "./meals";
import type { FormState } from "./actions";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export function WeeklyMenuForm({ action, values }: { action: (s: FormState, d: FormData) => Promise<FormState>; values: Record<number, Record<string, string>> }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {} as FormState);
  return (
    <form action={formAction} onSubmit={onSubmit} className="space-y-4">
      <FormError message={state.error} />
      {state.saved && !state.error && <p role="status" className="rounded-xl bg-lime-50 px-3 py-2 font-bold text-lime-900">Weekly menu saved. It repeats every week.</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {DAYS.map((name, i) => (
          <fieldset key={name} className="min-w-0 rounded-2xl border-2 border-[#f0e6d6] p-3">
            <legend className="px-1 font-extrabold">{name}</legend>
            <div className="space-y-2">
              {MEALS.map((m) => (
                <div key={m.key}>
                  <label className="label" htmlFor={`d${i + 1}-${m.key}`}>{m.icon} {m.label}</label>
                  <input className="input" id={`d${i + 1}-${m.key}`} name={`d${i + 1}-${m.key}`} maxLength={150} defaultValue={values[i + 1]?.[m.key] ?? ""} />
                </div>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <SubmitButton pending={pending}>Save weekly menu</SubmitButton>
    </form>
  );
}
