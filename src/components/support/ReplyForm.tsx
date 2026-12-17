"use client";
import { useActionForm } from "@/components/useActionForm";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";

export type ReplyState = { error?: string; sent?: number };

type StatusOption = { value: string; label: string };

// Reply box for a case. The OMG team version also lets the status be changed.
// Callers key it by case status and message count, so it starts fresh after each save.
export function ReplyForm({ action, label, hint, statusOptions, currentStatus }: {
  action: (s: ReplyState, d: FormData) => Promise<ReplyState>;
  label: string;
  hint?: string;
  statusOptions?: StatusOption[];
  currentStatus?: string;
}) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {} as ReplyState);
  return (
    <form action={formAction} onSubmit={onSubmit} className="space-y-3">
      <FormError message={state.error} />
      <div>
        <label className="label" htmlFor="body">{label}</label>
        {hint && <p id="body-hint" className="mb-1 text-sm text-gray-600">{hint}</p>}
        <textarea className="input" id="body" name="body" rows={4} maxLength={5000} aria-describedby={hint ? "body-hint" : undefined} />
      </div>
      {statusOptions && (
        <div className="max-w-xs">
          <label className="label" htmlFor="status">Status</label>
          <select className="input" id="status" name="status" defaultValue={currentStatus}>
            {statusOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      )}
      <SubmitButton pending={pending}>{statusOptions ? "Save" : "Send reply"}</SubmitButton>
    </form>
  );
}
