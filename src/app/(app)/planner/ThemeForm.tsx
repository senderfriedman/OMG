"use client";
import { useActionForm } from "@/components/useActionForm";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";
import type { ThemeState } from "./actions";

export function ThemeForm({ action, theme, notes }: { action: (s: ThemeState, d: FormData) => Promise<ThemeState>; theme: string; notes: string }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {} as ThemeState);
  return (
    <form action={formAction} onSubmit={onSubmit} className="grid gap-3 md:grid-cols-[1fr_2fr_auto] md:items-end">
      <div className="md:col-span-3"><FormError message={state.error} /></div>
      <div>
        <label className="label" htmlFor="theme">Theme or focus</label>
        <input className="input" id="theme" name="theme" maxLength={80} defaultValue={theme} placeholder="e.g. Minibeasts" />
      </div>
      <div>
        <label className="label" htmlFor="theme-notes">Notes (optional)</label>
        <input className="input" id="theme-notes" name="notes" maxLength={500} defaultValue={notes} placeholder="e.g. Books, songs, trip to the park" />
      </div>
      <SubmitButton pending={pending}>Save theme</SubmitButton>
      {state.saved && !state.error && <p role="status" className="font-bold text-lime-800 md:col-span-3">Theme saved.</p>}
    </form>
  );
}
