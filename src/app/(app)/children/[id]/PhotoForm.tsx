"use client";
import { useActionForm } from "@/components/useActionForm";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";
import { ImagePicker } from "@/components/ImagePicker";
import type { PhotoState } from "../photo-actions";

export function PhotoForm({ action, hasPhoto }: { action: (s: PhotoState, d: FormData) => Promise<PhotoState>; hasPhoto: boolean }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {} as PhotoState);
  return (
    <form key={state.saved} action={formAction} onSubmit={onSubmit} className="space-y-3">
      <FormError message={state.error} />
      {state.saved && !state.error && <p role="status" className="text-sm font-bold text-lime-800">Photo saved.</p>}
      <ImagePicker id="photo" name="photo" label={hasPhoto ? "Choose a new photo" : "Choose a photo"} hint="JPG, PNG or WebP. It's made smaller before uploading." maxSide={600} required />
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="consent" required className="mt-0.5 h-5 w-5 shrink-0" />
        <span>A parent or carer has agreed to me keeping this photo on their child&apos;s record.</span>
      </label>
      <SubmitButton pending={pending}>Save photo</SubmitButton>
    </form>
  );
}
