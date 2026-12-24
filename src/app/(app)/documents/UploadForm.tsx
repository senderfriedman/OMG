"use client";
import { useActionForm } from "@/components/useActionForm";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";
import { CATEGORIES } from "@/lib/documents";
import type { FormState } from "./actions";

export function UploadForm({ action, canShareWithAll }: { action: (s: FormState, d: FormData) => Promise<FormState>; canShareWithAll: boolean }) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {} as FormState);
  return (
    <form key={state.uploaded} action={formAction} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <FormError message={state.error} />
        {state.uploaded && !state.error && <p role="status" className="text-sm font-bold text-lime-800">Uploaded.</p>}
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="file">File</label>
        <p id="file-hint" className="mb-1 text-sm text-gray-600">PDF, photo (JPG or PNG), Word or Excel, up to 10 MB. PDFs and photos can be opened and printed here; Word and Excel files download.</p>
        <input className="input" id="file" name="file" type="file" required aria-describedby="file-hint" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx,application/pdf,image/jpeg,image/png" />
      </div>
      <div><label className="label" htmlFor="title">Title (optional)</label><input className="input" id="title" name="title" maxLength={150} placeholder="Uses the file name if left blank" /></div>
      <div>
        <label className="label" htmlFor="category">Type</label>
        <select className="input" id="category" name="category" defaultValue="OTHER">
          {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
      </div>
      {canShareWithAll && (
        <label className="flex items-center gap-2 sm:col-span-2">
          <input type="checkbox" name="forAll" className="h-5 w-5" /> Share with every OMG client (appears under From OMG)
        </label>
      )}
      <div className="sm:col-span-2"><SubmitButton pending={pending}>Upload</SubmitButton></div>
    </form>
  );
}
