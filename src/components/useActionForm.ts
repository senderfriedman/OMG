"use client";
import { startTransition, useActionState, type FormEvent } from "react";

/**
 * useActionState, but keeps what the user typed when the action returns an
 * error. React resets uncontrolled fields after a form action completes; here
 * we submit inside a transition instead. The form also keeps `action` so it
 * still submits without JavaScript.
 */
export function useActionForm<S>(action: (state: S, data: FormData) => Promise<S>, initial: S) {
  const [state, formAction, pending] = useActionState<S, FormData>(action, initial as Awaited<S>);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  };
  return { state, formAction, onSubmit, pending };
}
