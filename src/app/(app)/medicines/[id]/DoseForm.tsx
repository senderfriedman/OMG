"use client";
import { useEffect, useRef } from "react";
import { useActionForm } from "@/components/useActionForm";
import type { FormState } from "../actions";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";

export function DoseForm({ action, defaultDose }: { action: (s: FormState, d: FormData) => Promise<FormState>; defaultDose: string }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) ref.current?.reset(); }, [state]);
  return (
    <form ref={ref} action={formAction} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-3">
      <div className="sm:col-span-3"><FormError message={state.error} />{state.ok && <p role="status" className="text-sm text-violet-800">Dose recorded. Remember to tell the parent today.</p>}</div>
      <div><label className="label" htmlFor="time">Time given (blank = now)</label><input className="input" id="time" name="time" type="time" /></div>
      <div><label className="label" htmlFor="dose">Dose given</label><input className="input" id="dose" name="dose" defaultValue={defaultDose} required /></div>
      <div><label className="label" htmlFor="dnotes">Notes (optional)</label><input className="input" id="dnotes" name="notes" /></div>
      <div className="sm:col-span-3"><SubmitButton pending={pending}>Record dose</SubmitButton></div>
    </form>
  );
}
