"use client";
import { useState } from "react";
import { useActionForm } from "@/components/useActionForm";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";
import { ImagePicker } from "@/components/ImagePicker";
import type { LogoState } from "./actions";

export function LogoForm({ action, colour: saved }: { action: (s: LogoState, d: FormData) => Promise<LogoState>; colour: string | null }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {} as LogoState);
  const [colour, setColour] = useState(saved ?? "#7c3aed");
  const [found, setFound] = useState<"yes" | "no" | null>(null);
  return (
    <form key={state.saved} action={formAction} onSubmit={onSubmit} className="space-y-4">
      <FormError message={state.error} />
      {state.saved && !state.error && <p role="status" className="font-bold text-lime-800">Saved. Your colours are updated.</p>}
      <ImagePicker id="logo" name="logo" label="Your logo" hint="PNG with a clear background works best. JPG and WebP are fine too." maxSide={600} keepTransparency
        onColour={(hex) => { setFound(hex ? "yes" : "no"); if (hex) setColour(hex); }} />
      <div>
        <label className="label" htmlFor="colour">Main colour</label>
        <p id="colour-hint" className="mb-1 text-sm text-gray-600" aria-live="polite">
          {found === "yes" ? "We picked this colour from your logo. Change it if you like." : found === "no" ? "We couldn't find a clear colour in your logo, so choose one." : "Picked from your logo automatically when you choose it. You can change it."}
        </p>
        <div className="flex items-center gap-3">
          <input id="colour" name="colour" type="color" value={colour} onChange={(e) => setColour(e.target.value)} aria-describedby="colour-hint" className="h-11 w-16 cursor-pointer rounded-xl border-2 border-[#e9dfd0] bg-white p-1" />
          <span className="font-mono text-sm">{colour}</span>
        </div>
        <p className="mt-1 text-sm text-gray-600">Buttons are darkened automatically if needed, so text stays easy to read.</p>
      </div>
      <SubmitButton pending={pending}>Save</SubmitButton>
    </form>
  );
}
