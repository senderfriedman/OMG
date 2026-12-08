"use client";
import { useActionForm } from "@/components/useActionForm";
import { signup } from "../actions";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";

const fields: [string, string, string, boolean, string?][] = [
  ["signupCode", "Sign-up code from OMG", "text", true, "off"],
  ["settingName", "Setting name", "text", true],
  ["address", "Setting address", "text", true, "street-address"],
  ["phone", "Setting phone number", "tel", true, "tel"],
  ["ofstedNumber", "Ofsted registration number (optional)", "text", false],
  ["name", "Your full name", "text", true, "name"],
  ["email", "Your email", "email", true, "email"],
  ["password", "Password (at least 10 characters)", "password", true, "new-password"],
];

export function SignupForm() {
  const { state, formAction: action, onSubmit, pending } = useActionForm(signup, {});
  return (
    <form action={action} onSubmit={onSubmit} className="space-y-4">
      <FormError message={state.error} />
      {fields.map(([name, label, type, required, ac]) => (
        <div key={name}>
          <label className="label" htmlFor={name}>{label}</label>
          <input className="input" id={name} name={name} type={type} required={required} autoComplete={ac} />
        </div>
      ))}
      <SubmitButton pending={pending}>Create account</SubmitButton>
    </form>
  );
}
