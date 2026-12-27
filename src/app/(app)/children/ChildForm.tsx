"use client";
import { useActionForm } from "@/components/useActionForm";
import type { FormState } from "./actions";
import { FormError } from "@/components/FormError";
import { SubmitButton } from "@/components/SubmitButton";

type Values = {
  firstName?: string; lastName?: string; dateOfBirth?: string; homeAddress?: string; livesWith?: string;
  keyPersonId?: string; startDate?: string; leftDate?: string; dietaryRequirements?: string;
  allergies?: string; healthNotes?: string; collectionPassword?: string;
  knownAs?: string; gpName?: string; gpPhone?: string; gpAddress?: string; aboutChild?: string;
};

export function ChildForm({
  action,
  values = {},
  staff,
  submitLabel,
  fromSmartSuite = false,
}: {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  values?: Values;
  staff: { id: string; name: string }[];
  submitLabel: string;
  /** Details kept up to date from OMG's records: only the childminder's own fields are shown. */
  fromSmartSuite?: boolean;
}) {
  const { state, formAction, onSubmit, pending } = useActionForm(action, {});
  return (
    <form action={formAction} onSubmit={onSubmit} className="space-y-6">
      <FormError message={state.error} />
      {fromSmartSuite && (
        <p className="rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950">
          🔗 Names, date of birth, address, health details, GP and parents&apos; contact details come from OMG and stay up to date automatically.
          To change them, contact OMG. You can change everything below.
        </p>
      )}
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-base font-extrabold">Child</legend>
        {!fromSmartSuite && <>
        <div>
          <label className="label" htmlFor="firstName">First name</label>
          <input className="input" id="firstName" name="firstName" defaultValue={values.firstName} required />
        </div>
        <div>
          <label className="label" htmlFor="lastName">Surname</label>
          <input className="input" id="lastName" name="lastName" defaultValue={values.lastName} required />
        </div>
        <div>
          <label className="label" htmlFor="dateOfBirth">Date of birth</label>
          <input className="input" id="dateOfBirth" name="dateOfBirth" type="date" defaultValue={values.dateOfBirth} required />
        </div>
        <div>
          <label className="label" htmlFor="knownAs">Known as (optional)</label>
          <input className="input" id="knownAs" name="knownAs" defaultValue={values.knownAs} />
        </div>
        </>}
        <div>
          <label className="label" htmlFor="keyPersonId">Key person</label>
          <select className="input" id="keyPersonId" name="keyPersonId" defaultValue={values.keyPersonId ?? ""}>
            <option value="">Not assigned</option>
            {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        {!fromSmartSuite && <>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="homeAddress">Home address</label>
          <textarea className="input" id="homeAddress" name="homeAddress" rows={2} defaultValue={values.homeAddress} required />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="livesWith">Who the child normally lives with</label>
          <input className="input" id="livesWith" name="livesWith" defaultValue={values.livesWith} placeholder="e.g. Both parents" required />
        </div>
        </>}
        <div>
          <label className="label" htmlFor="startDate">Start date (optional)</label>
          <input className="input" id="startDate" name="startDate" type="date" defaultValue={values.startDate} />
        </div>
        <div>
          <label className="label" htmlFor="leftDate">Leaving date (optional)</label>
          <input className="input" id="leftDate" name="leftDate" type="date" defaultValue={values.leftDate} />
        </div>
      </fieldset>

      <fieldset className="grid gap-4">
        <legend className="mb-2 text-base font-extrabold">Health and diet</legend>
        {!fromSmartSuite && (
        <div>
          <label className="label" htmlFor="allergies">Allergies</label>
          <textarea className="input" id="allergies" name="allergies" rows={2} defaultValue={values.allergies} placeholder="Leave blank if none" />
        </div>
        )}
        <div>
          <label className="label" htmlFor="dietaryRequirements">Dietary requirements and preferences</label>
          <textarea className="input" id="dietaryRequirements" name="dietaryRequirements" rows={2} defaultValue={values.dietaryRequirements} />
        </div>
        {!fromSmartSuite && <>
        <div>
          <label className="label" htmlFor="healthNotes">Medical needs</label>
          <textarea className="input" id="healthNotes" name="healthNotes" rows={2} defaultValue={values.healthNotes} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="gpName">GP name (optional)</label>
            <input className="input" id="gpName" name="gpName" defaultValue={values.gpName} />
          </div>
          <div>
            <label className="label" htmlFor="gpPhone">GP phone (optional)</label>
            <input className="input" id="gpPhone" name="gpPhone" type="tel" defaultValue={values.gpPhone} />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="gpAddress">GP surgery address (optional)</label>
            <input className="input" id="gpAddress" name="gpAddress" defaultValue={values.gpAddress} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="aboutChild">About the child (optional)</label>
          <textarea className="input" id="aboutChild" name="aboutChild" rows={3} defaultValue={values.aboutChild} placeholder="Interests, settling in, what they call their parents, home language" />
        </div>
        </>}
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-base font-extrabold">Collection</legend>
        <div>
          <label className="label" htmlFor="collectionPassword">Collection password (optional)</label>
          <input className="input" id="collectionPassword" name="collectionPassword" defaultValue={values.collectionPassword} autoComplete="off" />
          <p className="mt-1 text-xs text-gray-600">Agreed with parents, for when someone not on the list has to collect.</p>
        </div>
      </fieldset>

      <SubmitButton pending={pending}>{submitLabel}</SubmitButton>
    </form>
  );
}
