"use client";
import { useActionForm } from "@/components/useActionForm";
import { useEffect, useRef } from "react";
import type { FormState } from "../actions";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";

export function ContactForm({ action }: { action: (s: FormState, d: FormData) => Promise<FormState> }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) ref.current?.reset(); }, [state]);
  const checks: [string, string, boolean][] = [
    ["isParentCarer", "Parent or carer", false],
    ["hasParentalResponsibility", "Has parental responsibility", false],
    ["hasLegalContact", "Has legal contact with the child", true],
    ["isEmergencyContact", "Emergency contact", false],
    ["canCollect", "Allowed to collect the child", false],
  ];
  return (
    <form ref={ref} action={formAction} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormError message={state.error} /></div>
      <div><label className="label" htmlFor="c-name">Full name</label><input className="input" id="c-name" name="name" required /></div>
      <div><label className="label" htmlFor="c-rel">Relationship to child</label><input className="input" id="c-rel" name="relationship" placeholder="e.g. Mother, Grandparent" required /></div>
      <div><label className="label" htmlFor="c-phone">Phone</label><input className="input" id="c-phone" name="phone" type="tel" required /></div>
      <div><label className="label" htmlFor="c-email">Email (optional)</label><input className="input" id="c-email" name="email" type="email" /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="c-address">Address (required for parents and carers)</label><textarea className="input" id="c-address" name="address" rows={2} /></div>
      <fieldset className="sm:col-span-2">
        <legend className="label">This person is…</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {checks.map(([name, label, def]) => (
            <label key={name} className="flex min-h-10 items-center gap-2 text-sm">
              <input type="checkbox" name={name} defaultChecked={def} className="h-5 w-5 accent-violet-600" /> {label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="sm:col-span-2"><SubmitButton pending={pending}>Add contact</SubmitButton></div>
    </form>
  );
}
