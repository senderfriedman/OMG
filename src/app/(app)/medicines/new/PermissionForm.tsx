"use client";
import { useActionForm } from "@/components/useActionForm";
import { createPermission } from "../actions";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";

export function PermissionForm({ childrenList, childId, today }: { childrenList: { id: string; name: string }[]; childId?: string; today: string }) {
  const { state, formAction, onSubmit, pending } = useActionForm(createPermission, {});
  return (
    <form action={formAction} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormError message={state.error} /></div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="childId">Child</label>
        <select className="input" id="childId" name="childId" defaultValue={childId ?? ""} required>
          <option value="" disabled>Choose…</option>
          {childrenList.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div><label className="label" htmlFor="medicineName">Medicine</label><input className="input" id="medicineName" name="medicineName" required /></div>
      <fieldset>
        <legend className="label">Prescribed?</legend>
        <div className="flex gap-6">
          <label className="flex min-h-10 items-center gap-2 text-sm"><input type="radio" name="prescribed" value="yes" className="h-5 w-5 accent-violet-600" required /> Yes</label>
          <label className="flex min-h-10 items-center gap-2 text-sm"><input type="radio" name="prescribed" value="no" className="h-5 w-5 accent-violet-600" /> No</label>
        </div>
      </fieldset>
      <div><label className="label" htmlFor="dosage">Dose and how to give it</label><input className="input" id="dosage" name="dosage" placeholder="e.g. 5ml by mouth" required /></div>
      <div><label className="label" htmlFor="whenToGive">When to give it</label><input className="input" id="whenToGive" name="whenToGive" placeholder="e.g. 12:00 daily, or if temperature over 38°C" required /></div>
      <div><label className="label" htmlFor="startDate">From</label><input className="input" id="startDate" name="startDate" type="date" defaultValue={today} required /></div>
      <div><label className="label" htmlFor="endDate">Until (optional)</label><input className="input" id="endDate" name="endDate" type="date" /></div>
      <div><label className="label" htmlFor="parentName">Permission given by (parent or carer)</label><input className="input" id="parentName" name="parentName" required /></div>
      <div><label className="label" htmlFor="permissionDate">Date permission given</label><input className="input" id="permissionDate" name="permissionDate" type="date" defaultValue={today} required /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="permissionForm">How the written permission was given</label><input className="input" id="permissionForm" name="permissionForm" placeholder="e.g. Signed medicine form, email, text message" required /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="notes">Notes (optional)</label><textarea className="input" id="notes" name="notes" rows={2} /></div>
      <label className="flex min-h-10 items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" name="written" className="h-5 w-5 accent-violet-600" /> I have the parent&apos;s written permission for this medicine
      </label>
      <div className="sm:col-span-2"><SubmitButton pending={pending}>Save permission</SubmitButton></div>
    </form>
  );
}
