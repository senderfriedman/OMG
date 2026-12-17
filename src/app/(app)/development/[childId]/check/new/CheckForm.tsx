"use client";
import { useActionForm } from "@/components/useActionForm";
import type { FormState } from "../../../actions";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";

export function CheckForm({ action, today }: { action: (s: FormState, d: FormData) => Promise<FormState>; today: string }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {});
  return (
    <form action={formAction} onSubmit={onSubmit} className="grid gap-4">
      <FormError message={state.error} />
      <div className="max-w-xs"><label className="label" htmlFor="completedOn">Date completed</label><input className="input" id="completedOn" name="completedOn" type="date" defaultValue={today} max={today} required /></div>
      <div><label className="label" htmlFor="psed">Personal, social and emotional development</label><textarea className="input" id="psed" name="psed" rows={3} required /></div>
      <div><label className="label" htmlFor="cl">Communication and language</label><textarea className="input" id="cl" name="cl" rows={3} required /></div>
      <div><label className="label" htmlFor="pd">Physical development</label><textarea className="input" id="pd" name="pd" rows={3} required /></div>
      <div><label className="label" htmlFor="strengths">Strengths (optional)</label><textarea className="input" id="strengths" name="strengths" rows={2} /></div>
      <div><label className="label" htmlFor="support">Areas where progress is less than expected, and how you will support them (optional)</label><textarea className="input" id="support" name="support" rows={3} /></div>
      <div><SubmitButton pending={pending}>Save progress check</SubmitButton></div>
    </form>
  );
}
