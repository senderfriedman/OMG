"use client";
import { useActionForm } from "@/components/useActionForm";
import { useEffect, useRef } from "react";
import { addAssistant } from "./actions";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";

export function AddAssistantForm() {
  const { state, formAction: action, onSubmit, pending } = useActionForm(addAssistant, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) ref.current?.reset(); }, [state]);
  return (
    <form ref={ref} action={action} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-3">
      <div className="sm:col-span-3"><FormError message={state.error} />{state.ok && <p role="status" className="text-sm text-violet-800">{state.ok}</p>}</div>
      <div><label className="label" htmlFor="a-name">Full name</label><input className="input" id="a-name" name="name" required /></div>
      <div><label className="label" htmlFor="a-email">Email</label><input className="input" id="a-email" name="email" type="email" required /></div>
      <div><label className="label" htmlFor="a-pw">Temporary password</label><input className="input" id="a-pw" name="password" type="text" autoComplete="off" minLength={10} required /></div>
      <div className="sm:col-span-3"><SubmitButton pending={pending}>Add assistant</SubmitButton></div>
    </form>
  );
}
