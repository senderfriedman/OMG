"use client";
import { useActionForm } from "@/components/useActionForm";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";
import { CopyButton } from "@/components/CopyButton";
import type { InviteState } from "./actions";

export function InviteForm({ action }: { action: (s: InviteState, d: FormData) => Promise<InviteState> }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {} as InviteState);
  return (
    <div className="space-y-4">
      {state.link && (
        <div role="status" className="rounded-2xl border-2 border-lime-300 bg-lime-50 p-4">
          <p className="font-extrabold">Invitation ready for {state.email}</p>
          <p className="text-sm text-gray-700">Copy the link now and send it to your client. For security it is only shown once. It works one time and expires in 7 days.</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input className="input min-w-0 flex-1 font-mono text-sm" value={state.link} readOnly aria-label="Invitation link" onFocus={(e) => e.currentTarget.select()} />
            <CopyButton text={state.link} />
          </div>
        </div>
      )}
      <form key={state.made} action={formAction} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><FormError message={state.error} /></div>
        <div><label className="label" htmlFor="email">Client&apos;s email</label><input className="input" id="email" name="email" type="email" required /></div>
        <div><label className="label" htmlFor="note">Note for your team (optional)</label><input className="input" id="note" name="note" maxLength={150} placeholder="e.g. Little Acorns, Sarah Jones" /></div>
        <div className="sm:col-span-2"><SubmitButton pending={pending}>Create invitation link</SubmitButton></div>
      </form>
    </div>
  );
}
