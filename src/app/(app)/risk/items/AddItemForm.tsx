"use client";
import { useActionForm } from "@/components/useActionForm";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";
import type { FormState } from "../actions";

export function AddItemForm({ action, areas }: { action: (s: FormState, d: FormData) => Promise<FormState>; areas: { value: string; label: string }[] }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {} as FormState);
  return (
    <form key={state.saved} action={formAction} onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-[12rem_1fr_auto] sm:items-end">
      <div className="sm:col-span-3"><FormError message={state.error} /></div>
      <div>
        <label className="label" htmlFor="area">Where</label>
        <select className="input" id="area" name="area" defaultValue="INDOORS">{areas.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}</select>
      </div>
      <div><label className="label" htmlFor="label">What to check</label><input className="input" id="label" name="label" maxLength={200} required placeholder="e.g. Dog kept in the kitchen behind the gate" /></div>
      <SubmitButton pending={pending}>Add</SubmitButton>
    </form>
  );
}
