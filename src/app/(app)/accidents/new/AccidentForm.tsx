"use client";
import { useActionForm } from "@/components/useActionForm";
import { createAccident } from "../actions";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";

export function AccidentForm({ childrenList, childId, now }: { childrenList: { id: string; name: string }[]; childId?: string; now: string }) {
  const { state, formAction, onSubmit, pending } = useActionForm(createAccident, {});
  return (
    <form action={formAction} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormError message={state.error} /></div>
      <div>
        <label className="label" htmlFor="childId">Child</label>
        <select className="input" id="childId" name="childId" defaultValue={childId ?? ""} required>
          <option value="" disabled>Choose…</option>
          {childrenList.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div><label className="label" htmlFor="occurredAt">Date and time</label><input className="input" id="occurredAt" name="occurredAt" type="datetime-local" defaultValue={now} max={now} required /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="location">Where it happened</label><input className="input" id="location" name="location" required /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="whatHappened">What happened</label><textarea className="input" id="whatHappened" name="whatHappened" rows={3} required /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="injury">Injury</label><textarea className="input" id="injury" name="injury" rows={2} required /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="firstAid">First aid given</label><textarea className="input" id="firstAid" name="firstAid" rows={2} required /></div>
      <label className="flex items-start gap-2 text-sm sm:col-span-2">
        <input type="checkbox" name="serious" className="mt-0.5 h-5 w-5 accent-violet-600" />
        <span>Serious accident, illness or injury — must be reported to Ofsted (within 14 days) and to the local child protection agency</span>
      </label>
      <div className="sm:col-span-2"><SubmitButton pending={pending}>Save record</SubmitButton></div>
    </form>
  );
}
