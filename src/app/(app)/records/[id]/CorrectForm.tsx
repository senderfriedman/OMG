"use client";
import { useActionForm } from "@/components/useActionForm";
import type { FormState } from "../actions";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";

export function CorrectForm({ action, values }: { action: (s: FormState, d: FormData) => Promise<FormState>; values: Record<string, string> }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {});
  return (
    <form action={formAction} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormError message={state.error} /></div>
      <div><label className="label" htmlFor="signIn">Arrived</label><input className="input" id="signIn" name="signIn" type="time" defaultValue={values.signIn} required /></div>
      <div><label className="label" htmlFor="signOut">Left (blank if still here)</label><input className="input" id="signOut" name="signOut" type="time" defaultValue={values.signOut} /></div>
      <div><label className="label" htmlFor="droppedOffBy">Dropped off by</label><input className="input" id="droppedOffBy" name="droppedOffBy" defaultValue={values.droppedOffBy} /></div>
      <div><label className="label" htmlFor="collectedBy">Collected by</label><input className="input" id="collectedBy" name="collectedBy" defaultValue={values.collectedBy} /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="reason">Reason for correction</label><input className="input" id="reason" name="reason" required /></div>
      <div className="sm:col-span-2"><SubmitButton pending={pending}>Save correction</SubmitButton></div>
    </form>
  );
}
