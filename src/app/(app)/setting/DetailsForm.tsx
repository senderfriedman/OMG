"use client";
import { useActionForm } from "@/components/useActionForm";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";
import type { DetailsState } from "./actions";

type Values = { name: string; address: string; phone: string; email: string; ofstedNumber: string };

export function DetailsForm({ action, values }: { action: (s: DetailsState, d: FormData) => Promise<DetailsState>; values: Values }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {} as DetailsState);
  return (
    <form action={formAction} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormError message={state.error} /></div>
      <div><label className="label" htmlFor="s-name">Setting name</label><input className="input" id="s-name" name="name" required maxLength={100} defaultValue={values.name} /></div>
      <div>
        <label className="label" htmlFor="s-phone">Phone number</label>
        <input className="input" id="s-phone" name="phone" type="tel" required minLength={10} maxLength={20} pattern="[0-9+() ]{10,20}" defaultValue={values.phone} aria-describedby="s-phone-hint" />
        <p id="s-phone-hint" className="mt-1 text-sm text-gray-600">Shown on printed records and at the end of daily texts to parents.</p>
      </div>
      <div>
        <label className="label" htmlFor="s-email">Email for parents</label>
        <input className="input" id="s-email" name="email" type="email" maxLength={120} defaultValue={values.email} aria-describedby="s-email-hint" />
        <p id="s-email-hint" className="mt-1 text-sm text-gray-600">When parents reply to a feedback email, it comes here.</p>
      </div>
      <div className="sm:col-span-2"><label className="label" htmlFor="s-address">Address</label><textarea className="input" id="s-address" name="address" required rows={2} maxLength={300} defaultValue={values.address} /></div>
      <div><label className="label" htmlFor="s-ofsted">Ofsted registration number (optional)</label><input className="input" id="s-ofsted" name="ofstedNumber" maxLength={20} defaultValue={values.ofstedNumber} /></div>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <SubmitButton pending={pending}>Save details</SubmitButton>
        {state.saved && !state.error && <p role="status" className="font-bold text-lime-800">Details saved.</p>}
      </div>
    </form>
  );
}
