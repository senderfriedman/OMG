"use client";
import { useActionForm } from "@/components/useActionForm";
import { useState } from "react";
import { signInChild, signOutChild, type RowState } from "./actions";
import { SubmitButton } from "@/components/SubmitButton";
import { Avatar } from "@/components/Avatar";
import Link from "next/link";

type Props = {
  child: { id: string; name: string; age: string; allergies: string; photo: { updatedAt: Date } | null };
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
    <li className="py-4 first:pt-2">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 gap-3">
          <Avatar id={child.id} name={child.name} photo={child.photo} />
          <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 font-extrabold">
            {child.name} <span className="text-sm font-semibold text-gray-600">{child.age}</span>
            {open ? <span className="pill bg-emerald-100 text-emerald-800">Here</span> : sessionsToday.length ? <span className="pill bg-sky-100 text-sky-800">Gone home</span> : <span className="pill bg-gray-100 text-gray-700">Not arrived</span>}
          </p>
          {child.allergies && <p className="mt-0.5"><span className="pill bg-rose-100 text-rose-800">⚠️ Allergies: {child.allergies}</span></p>}
          <p className="text-sm text-gray-700">
            {open ? (
              <span className="font-medium text-violet-800">Here since {open.signInAt} (dropped off by {open.droppedOffBy})</span>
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
              "Not arrived yet"
            )}
          </p>
          {(open || sessionsToday.length > 0) && (
            <Link href={`/diary/${child.id}`} className="mt-1 inline-flex min-h-9 items-center gap-1 rounded-full bg-violet-50 px-3 text-sm font-extrabold text-violet-800 hover:bg-violet-100">
              🍽️ Meals and sleep<span className="sr-only"> for {child.name}</span>
            </Link>
          )}
          </div>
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
                    <input type="checkbox" name="confirmed" className="h-5 w-5 accent-violet-600" />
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
