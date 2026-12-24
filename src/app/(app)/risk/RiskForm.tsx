"use client";
import { useState } from "react";
import { useActionForm } from "@/components/useActionForm";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";
import type { FormState } from "./actions";

type Item = { id: string; label: string; area: string; areaLabel: string; result?: string; action?: string };

const CHOICES = [
  { value: "OK", label: "OK", on: "border-lime-600 bg-lime-100 text-lime-900" },
  { value: "ISSUE", label: "Issue", on: "border-red-600 bg-red-100 text-red-900" },
  { value: "NA", label: "Not today", on: "border-gray-500 bg-gray-100 text-gray-800" },
];

export function RiskForm({ action, items, notes, done }: { action: (s: FormState, d: FormData) => Promise<FormState>; items: Item[]; notes: string; done: boolean }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {} as FormState);
  const [results, setResults] = useState<Record<string, string>>(() => Object.fromEntries(items.filter((i) => i.result).map((i) => [i.id, i.result!])));
  const groups = [...new Set(items.map((i) => i.area))];

  const allOk = () => setResults((r) => Object.fromEntries(items.map((i) => [i.id, r[i.id] === "ISSUE" ? "ISSUE" : "OK"])));

  return (
    <form action={formAction} onSubmit={onSubmit} className="space-y-5">
      <FormError message={state.error} />
      {state.saved && !state.error && <p role="status" className="rounded-xl bg-lime-50 px-3 py-2 font-bold text-lime-900">Saved. Thank you!</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn-secondary" onClick={allOk}>Mark everything OK</button>
        <span className="text-sm text-gray-600">Then change anything that isn&apos;t.</span>
      </div>
      {groups.map((g) => {
        const rows = items.filter((i) => i.area === g);
        return (
          <fieldset key={g} className="rounded-2xl border-2 border-[#f0e6d6] p-3">
            <legend className="px-2 text-lg font-extrabold">{rows[0].areaLabel}</legend>
            <ul className="divide-y divide-[#f3ebdf]">
              {rows.map((item) => {
                const value = results[item.id];
                return (
                  <li key={item.id} className="py-3">
                    <fieldset>
                      <legend className="mb-2 break-words font-semibold">{item.label}</legend>
                      <div className="flex flex-wrap gap-2">
                        {CHOICES.map((c) => (
                          <label key={c.value} className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-full border-2 px-4 font-bold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-violet-600 ${value === c.value ? c.on : "border-[#e6dccb] bg-white"}`}>
                            <input type="radio" className="sr-only" name={`result_${item.id}`} value={c.value} checked={value === c.value} onChange={() => setResults((r) => ({ ...r, [item.id]: c.value }))} />
                            {c.label}
                          </label>
                        ))}
                      </div>
                      {value === "ISSUE" && (
                        <div className="mt-2">
                          <label className="label" htmlFor={`action_${item.id}`}>What did you do about it?</label>
                          <input className="input" id={`action_${item.id}`} name={`action_${item.id}`} defaultValue={item.action} maxLength={500} required placeholder="e.g. Moved the cable behind the sofa" />
                        </div>
                      )}
                    </fieldset>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        );
      })}
      <div>
        <label className="label" htmlFor="notes">Notes (optional)</label>
        <textarea className="input min-h-20" id="notes" name="notes" maxLength={2000} defaultValue={notes} placeholder="Anything else you noticed or changed today" />
      </div>
      <SubmitButton pending={pending}>{done ? "Save changes" : "Save today's check"}</SubmitButton>
    </form>
  );
}
