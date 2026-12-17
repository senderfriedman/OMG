"use client";
import { useEffect, useRef } from "react";
import { useActionForm } from "@/components/useActionForm";
import type { FormState } from "../actions";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";
import { AreaCheckboxes } from "@/components/AreaCheckboxes";

export function ObservationForm({ action, today }: { action: (s: FormState, d: FormData) => Promise<FormState>; today: string }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) ref.current?.reset(); }, [state]);
  return (
    <form ref={ref} action={formAction} onSubmit={onSubmit} className="grid gap-4">
      <FormError message={state.error} />
      {state.ok && <p role="status" className="text-sm font-bold text-emerald-800">Observation saved.</p>}
      <div className="max-w-xs"><label className="label" htmlFor="observedOn">Date</label><input className="input" id="observedOn" name="observedOn" type="date" defaultValue={today} max={today} required /></div>
      <div><label className="label" htmlFor="note">What did you see or hear?</label><textarea className="input" id="note" name="note" rows={3} required /></div>
      <AreaCheckboxes idPrefix="obs" />
      <div><label className="label" htmlFor="nextSteps">Next steps (optional)</label><textarea className="input" id="nextSteps" name="nextSteps" rows={2} placeholder="How will you support their learning next?" /></div>
      <div><SubmitButton pending={pending}>Save observation</SubmitButton></div>
    </form>
  );
}
