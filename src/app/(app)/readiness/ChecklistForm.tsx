"use client";
import { useActionForm } from "@/components/useActionForm";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";
import type { ChecklistDef } from "@/lib/readiness";
import type { FormState } from "./actions";

type Saved = Record<string, { done: boolean; date: string }>;

export function ChecklistForm({ action, items, saved, canEdit }: { action: (s: FormState, d: FormData) => Promise<FormState>; items: ChecklistDef[]; saved: Saved; canEdit: boolean }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {} as FormState);
  return (
    <form action={formAction} onSubmit={onSubmit} className="space-y-4">
      <FormError message={state.error} />
      {!canEdit && <p className="text-sm text-gray-700">Only the childminder can change these answers.</p>}
      <ul className="divide-y divide-[#f3ebdf]">
        {items.map((d) => (
          <li key={d.key} className="grid gap-2 py-3 sm:grid-cols-[1fr_auto] sm:items-start">
            <label className="flex gap-3">
              <input type="checkbox" name={`done_${d.key}`} defaultChecked={saved[d.key]?.done} disabled={!canEdit} className="mt-1 h-5 w-5 shrink-0" aria-describedby={`help-${d.key}`} />
              <span>
                <span className="font-bold">{d.title}</span>
                <span id={`help-${d.key}`} className="block text-sm text-gray-700">{d.help}</span>
              </span>
            </label>
            {d.date && (
              <div className="ps-8 sm:ps-0">
                <label className="label text-sm" htmlFor={`date_${d.key}`}>{d.date.label}</label>
                <input className="input" type="date" id={`date_${d.key}`} name={`date_${d.key}`} defaultValue={saved[d.key]?.date} disabled={!canEdit} />
              </div>
            )}
          </li>
        ))}
      </ul>
      {canEdit && (
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton pending={pending}>Save checklist</SubmitButton>
          {state.saved && !state.error && <p role="status" className="text-sm font-bold text-lime-800">Saved. Your score has been updated.</p>}
        </div>
      )}
    </form>
  );
}
