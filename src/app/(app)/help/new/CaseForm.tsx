"use client";
import { useActionForm } from "@/components/useActionForm";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";
import type { FormState } from "../actions";

export function CaseForm({ action }: { action: (s: FormState, d: FormData) => Promise<FormState> }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {} as FormState);
  return (
    <form action={formAction} onSubmit={onSubmit} className="space-y-4">
      <FormError message={state.error} />
      <fieldset>
        <legend className="label">What is it about?</legend>
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2"><input type="radio" name="type" value="PROBLEM" defaultChecked /> Something isn&apos;t working</label>
          <label className="flex items-center gap-2"><input type="radio" name="type" value="FEATURE" /> I&apos;d like a new feature</label>
          <label className="flex items-center gap-2"><input type="radio" name="type" value="GENERAL" /> General question</label>
        </div>
      </fieldset>
      <div>
        <label className="label" htmlFor="subject">Title</label>
        <input className="input" id="subject" name="subject" maxLength={150} required placeholder="e.g. Can't sign a child out on my tablet" />
      </div>
      <div>
        <label className="label" htmlFor="body">Details</label>
        <p id="body-hint" className="mb-1 text-sm text-gray-600">For a problem, say what you were doing and what happened. Please don&apos;t include children&apos;s full names or health details.</p>
        <textarea className="input" id="body" name="body" rows={6} maxLength={5000} required aria-describedby="body-hint" />
      </div>
      <SubmitButton pending={pending}>Open case</SubmitButton>
    </form>
  );
}
