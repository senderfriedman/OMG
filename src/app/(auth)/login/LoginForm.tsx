"use client";
import { useActionForm } from "@/components/useActionForm";
import { login } from "../actions";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";

export function LoginForm() {
  const { state, formAction: action, onSubmit, pending } = useActionForm(login, {});
  return (
    <form action={action} onSubmit={onSubmit} className="space-y-4">
      <FormError message={state.error} />
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input className="input" id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input className="input" id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      <SubmitButton pending={pending}>Sign in</SubmitButton>
    </form>
  );
}
