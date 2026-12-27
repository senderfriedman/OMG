"use client";
import { useActionForm } from "@/components/useActionForm";
import { signup } from "../actions";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";
import { ImagePicker } from "@/components/ImagePicker";
import { useState } from "react";

const fields: [string, string, string, boolean, string?][] = [
  ["settingName", "Setting name", "text", true],
  ["address", "Setting address", "text", true, "street-address"],
  ["phone", "Setting phone number", "tel", true, "tel"],
  ["ofstedNumber", "Ofsted registration number (optional)", "text", false],
  ["name", "Your full name", "text", true, "name"],
];

// With an invitation the email is fixed to the invited address; without one
// (first OMG team account only) the sign-up code is needed.
export function SignupForm({ invite, inviteEmail }: { invite?: string; inviteEmail?: string }) {
  const { state, formAction: action, onSubmit, pending } = useActionForm(signup, {});
  const [colour, setColour] = useState("");
  return (
    <form action={action} onSubmit={onSubmit} className="space-y-4">
      <FormError message={state.error} />
      {invite ? (
        <input type="hidden" name="invite" value={invite} />
      ) : (
        <div>
          <label className="label" htmlFor="signupCode">Sign-up code</label>
          <input className="input" id="signupCode" name="signupCode" required autoComplete="off" />
        </div>
      )}
      {fields.map(([name, label, type, required, ac]) => (
        <div key={name}>
          <label className="label" htmlFor={name}>{label}</label>
          <input className="input" id={name} name={name} type={type} required={required} autoComplete={ac} />
        </div>
      ))}
      <div className="rounded-2xl border-2 border-dashed border-[#e9dfd0] p-3">
        <ImagePicker id="logo" name="logo" label="Your setting's logo (optional)" hint="We'll show it at the top of every page and match the app's colours to it. You can add or change it later in Settings." maxSide={600} keepTransparency onColour={(hex) => setColour(hex ?? "")} />
        <input type="hidden" name="colour" value={colour} />
      </div>
      <div>
        <label className="label" htmlFor="email">Your email</label>
        {inviteEmail ? (
          <>
            <input className="input bg-gray-100" id="email" type="email" value={inviteEmail} readOnly aria-describedby="email-hint" />
            <p id="email-hint" className="mt-1 text-sm text-gray-600">This invitation is for this email address.</p>
          </>
        ) : (
          <input className="input" id="email" name="email" type="email" required autoComplete="email" />
        )}
      </div>
      <div>
        <label className="label" htmlFor="password">Choose a password (at least 10 characters)</label>
        <input className="input" id="password" name="password" type="password" required minLength={10} autoComplete="new-password" />
      </div>
      <SubmitButton pending={pending}>Create account</SubmitButton>
    </form>
  );
}
