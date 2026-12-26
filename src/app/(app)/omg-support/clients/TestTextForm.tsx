"use client";
import { useActionState } from "react";
import { SubmitButton } from "@/components/SubmitButton";
import type { TestTextState } from "./actions";

export function TestTextForm({ action }: { action: (s: TestTextState, d: FormData) => Promise<TestTextState> }) {
  const [state, formAction, pending] = useActionState(action, {} as TestTextState);
  return (
    <form action={formAction} className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <div>
          <label className="label" htmlFor="test-to">Your mobile number</label>
          <input className="input w-56" id="test-to" name="to" type="tel" required placeholder="07700 900123" />
        </div>
        <SubmitButton pending={pending}>Send a test text</SubmitButton>
      </div>
      {state.result && (
        <p role="status" className={`rounded-xl px-3 py-2 text-sm ${state.ok ? "bg-lime-50 text-lime-900" : "bg-red-50 text-red-900"}`}>{state.result}</p>
      )}
    </form>
  );
}
