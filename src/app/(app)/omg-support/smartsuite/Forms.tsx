"use client";
import { useActionState } from "react";
import type { ActionState } from "./actions";
import { SubmitButton } from "@/components/SubmitButton";

function Message({ state }: { state: ActionState }) {
  if (state.error) return <p role="alert" className="text-sm font-bold text-red-800">{state.error}</p>;
  if (state.ok) return <p role="status" className="text-sm font-bold text-lime-800">{state.ok}</p>;
  return null;
}

export function ActionButton({ action, label, className = "btn-primary" }: { action: () => Promise<ActionState>; label: string; className?: string }) {
  const [state, formAction] = useActionState(async () => action(), {});
  return (
    <form action={formAction} className="flex flex-wrap items-center gap-3">
      <SubmitButton className={className}>{label}</SubmitButton>
      <Message state={state} />
    </form>
  );
}

export function TermForm({ action }: { action: (s: ActionState, d: FormData) => Promise<ActionState> }) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <div>
        <label className="label" htmlFor="term-name">Term</label>
        <input className="input" id="term-name" name="name" placeholder="Autumn 2027" required />
      </div>
      <div>
        <label className="label" htmlFor="term-start">First day</label>
        <input className="input" id="term-start" name="startDate" type="date" required />
      </div>
      <SubmitButton className="btn-secondary">Save term</SubmitButton>
      <Message state={state} />
    </form>
  );
}
