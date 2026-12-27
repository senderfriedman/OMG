"use client";
import { useActionForm } from "@/components/useActionForm";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";
import { PrintFields } from "./PrintFields";
import type { FormState } from "./actions";

export function PrintForm({ id, action, values }: { id: string; action: (s: FormState, d: FormData) => Promise<FormState>; values: { copies: number; printColour: string; doubleSided: boolean; printNotes: string } }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {} as FormState);
  return (
    <form action={formAction} onSubmit={onSubmit} className="mt-2 space-y-2">
      <FormError message={state.error} />
      <PrintFields idPrefix={`p-${id}`} values={values} />
      <SubmitButton pending={pending} className="btn-secondary min-h-9 px-4">Save instructions</SubmitButton>
    </form>
  );
}
