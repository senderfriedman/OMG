"use client";
import { useActionForm } from "@/components/useActionForm";
import { useState } from "react";
import { signInChild, signOutChild, type RowState } from "./actions";
import { SubmitButton } from "@/components/SubmitButton";

type Props = {
  child: { id: string; name: string; age: string; allergies: string };
  open: { id: string; signInAt: string; droppedOffBy: string } | null;
  sessionsToday: { in: string; out: string; collectedBy: string; notAuthorised: boolean }[];
  collectors: { id: string; label: string }[];
};

export function ChildRow({ child, open, sessionsToday, collectors }: Props) {
  const action = open ? signOutChild.bind(null, open.id) : signInChild.bind(null, child.id);
  const { state, formAction, onSubmit, pending } = useActionForm<RowState>(action, {});
  const [collector, setCollector] = useState("");
  const idp = `r-${child.id}`;

  return (
    <li className="py-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-semibold">
            {child.name} <span className="text-sm font-normal text-gray-600">· {child.age}</span>
          </p>
          {child.allergies && <p className="text-sm font-semibold text-red-700">Allergies: {child.allergies}</p>}
          <p className="text-sm text-gray-700">
            {open ? (
              <span className="font-medium text-teal-800">Here since {open.signInAt} (dropped off by {open.droppedOffBy})</span>
            ) : sessionsToday.length ? (
              <>
                Left —{" "}
                {sessionsToday.map((s, i) => (
                  <span key={i}>
                    {i > 0 && "; "}
                    {s.in}–{s.out}, collected by {s.collectedBy}
                    {s.notAuthorised && <strong className="text-amber-800"> (not on collection list — checked with parent)</strong>}
                  </span>
                ))}
              </>
            ) : (
              "Not arrived"
            )}
          </p>
        </div>

        <form action={formAction} onSubmit={onSubmit} className="flex flex-wrap items-end gap-2">
          <div>
            <label className="label" htmlFor={`${idp}-time`}>Time</label>
            <input className="input w-28" id={`${idp}-time`} name="time" type="time" aria-describedby={`${idp}-timehint`} />
            <span id={`${idp}-timehint`} className="sr-only">Leave blank to use the current time</span>
          </div>
          {open ? (
            <>
              <div>
                <label className="label" htmlFor={`${idp}-col`}>Collected by</label>
                <select className="input w-56" id={`${idp}-col`} name="collector" value={collector} onChange={(e) => setCollector(e.target.value)} required>
                  <option value="" disabled>Choose…</option>
                  {collectors.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                  <option value="__other">Someone not on the list…</option>
                </select>
              </div>
              {collector === "__other" && (
                <>
                  <div>
                    <label className="label" htmlFor={`${idp}-other`}>Name</label>
                    <input className="input w-48" id={`${idp}-other`} name="otherCollector" required />
                  </div>
                  <label className="flex min-h-10 max-w-xs items-center gap-2 text-sm">
                    <input type="checkbox" name="confirmed" className="h-5 w-5 accent-teal-700" />
                    Checked with the parent or the collection password
                  </label>
                </>
              )}
              <SubmitButton pending={pending} className="btn-secondary">Sign out</SubmitButton>
            </>
          ) : (
            <>
              <div>
                <label className="label" htmlFor={`${idp}-drop`}>Dropped off by</label>
                <input className="input w-48" id={`${idp}-drop`} name="droppedOffBy" list={`${idp}-dl`} required />
                <datalist id={`${idp}-dl`}>{collectors.map((c) => <option key={c.id} value={c.label} />)}</datalist>
              </div>
              <SubmitButton pending={pending}>Sign in</SubmitButton>
            </>
          )}
        </form>
      </div>
      {state.error && <p role="alert" className="mt-2 text-sm text-red-700">{state.error}</p>}
    </li>
  );
}
