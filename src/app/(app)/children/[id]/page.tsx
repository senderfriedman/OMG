import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/time";
import { addContact, deleteContact, setContactCanCollect, setContactDailyText } from "../actions";
import { ukMobile } from "@/lib/daily-text";
import { ContactForm } from "./ContactForm";
import { Avatar } from "@/components/Avatar";
import { SubmitButton } from "@/components/SubmitButton";
import { removeChildPhoto, saveChildPhoto } from "../photo-actions";
import { PhotoForm } from "./PhotoForm";

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-2 sm:grid-cols-3">
      <dt className="text-sm font-medium text-gray-600">{label}</dt>
      <dd className="text-sm sm:col-span-2 whitespace-pre-line">{value || <span className="text-gray-500">—</span>}</dd>
    </div>
  );
}

export default async function ChildPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ added?: string }> }) {
  const { id } = await params;
  const { added } = await searchParams;
  const user = await requireUser();
  const child = await db.child.findFirst({
    where: { id, settingId: user.settingId },
    include: { photo: { select: { updatedAt: true, addedByName: true } }, keyPerson: true, contacts: { orderBy: { sortOrder: "asc" } }, _count: { select: { medicinePermissions: true, accidents: true } } },
  });
  if (!child) notFound();
  const parents = child.contacts.filter((c) => c.isParentCarer);
  const emergency = child.contacts.filter((c) => c.isEmergencyContact);
  const missing = [
    parents.length === 0 && "a parent or carer",
    emergency.length === 0 && "an emergency contact",
    !child.contacts.some((c) => c.canCollect) && "someone allowed to collect",
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-3 text-2xl font-extrabold sm:text-3xl"><Avatar size="lg" id={child.id} name={`${child.firstName} ${child.lastName}`} photo={child.photo} />{child.firstName} {child.lastName}</h1>
        <Link className="btn-secondary" href={`/children/${child.id}/edit`}>Edit details</Link>
      </div>
      {added && <p role="status" className="rounded-md border border-violet-200 bg-violet-50 px-3 py-2 text-sm text-violet-900">Child added. Now add their parents or carers and emergency contacts.</p>}
      {child.smartsuiteId && (
        <p className="rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950">
          🔗 From OMG&apos;s onboarding records. The child&apos;s details and parents&apos; contacts stay up to date automatically; to change them, contact OMG.
          {child.smartsuiteSyncedAt && <> Last updated {formatDateTime(child.smartsuiteSyncedAt)}.</>}
        </p>
      )}
      {child.collectionNote && !child.contacts.some((c) => c.canCollect) && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <p className="font-bold">Please confirm who may collect {child.knownAs || child.firstName}.</p>
          <p className="mt-1">The parents wrote: <span className="whitespace-pre-line italic">“{child.collectionNote}”</span></p>
          <p className="mt-1">Use <strong>Allow to collect</strong> on each person below, or add anyone else as a contact.</p>
        </div>
      )}
      {missing.length > 0 && (
        <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Still needed for this child&apos;s record: {missing.join(", ")}.
        </p>
      )}

      <section className="card">
        <h2 className="mb-2 text-lg font-extrabold">Details</h2>
        <dl className="divide-y divide-gray-100">
          {child.knownAs && <Row label="Known as" value={child.knownAs} />}
          <Row label="Date of birth" value={formatDate(child.dateOfBirth)} />
          <Row label="Home address" value={child.homeAddress} />
          <Row label="Normally lives with" value={child.livesWith} />
          <Row label="Key person" value={child.keyPerson?.name} />
          <Row label="Start date" value={formatDate(child.startDate)} />
          {child.leftDate && <Row label="Leaving date" value={formatDate(child.leftDate)} />}
          <Row label="Allergies" value={child.allergies && <span className="font-extrabold text-red-700">{child.allergies}</span>} />
          <Row label="Dietary requirements" value={child.dietaryRequirements} />
          <Row label="Medical needs" value={child.healthNotes} />
          {(child.gpName || child.gpPhone || child.gpAddress) && <Row label="GP" value={[child.gpName, child.gpPhone, child.gpAddress].filter(Boolean).join("\n")} />}
          {child.aboutChild && <Row label="About the child" value={child.aboutChild} />}
          {child.collectionNote && <Row label="Parents said may collect" value={child.collectionNote} />}
          <Row label="Collection password" value={child.collectionPassword ? "Set" : ""} />
        </dl>
      </section>

      <section className="card">
        <h2 className="mb-2 text-lg font-extrabold">Photo</h2>
        <p className="mb-3 text-sm text-gray-700">A recent photo helps everyone recognise {child.firstName}. It&apos;s only seen by people signed in to your setting.</p>
        {child.photo && (
          <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-gray-600">
            <span>Added by {child.photo.addedByName}.</span>
            <form action={removeChildPhoto.bind(null, child.id)}><SubmitButton className="btn-danger min-h-9 px-3">Remove photo</SubmitButton></form>
          </div>
        )}
        <PhotoForm action={saveChildPhoto.bind(null, child.id)} hasPhoto={!!child.photo} />
      </section>

      <section className="card">
        <h2 className="mb-3 text-lg font-extrabold">Medicines and accidents</h2>
        <div className="flex flex-wrap gap-2">
          <Link className="btn-secondary" href={`/medicines/new?child=${child.id}`}>Add medicine permission</Link>
          <Link className="btn-secondary" href={`/accidents/new?child=${child.id}`}>Record accident or injury</Link>
          <Link className="btn-secondary" href={`/development/${child.id}`}>🌱 Development</Link>
        </div>
        <p className="mt-3 text-sm text-gray-700">
          {child._count.medicinePermissions} medicine permission(s) and {child._count.accidents} accident record(s) on file —
          see <Link className="text-violet-800 underline" href="/medicines?show=all">Medicines</Link> and <Link className="text-violet-800 underline" href="/accidents">Accidents</Link>.
        </p>
      </section>

      <section className="card">
        <h2 className="mb-4 text-lg font-extrabold">Parents, carers and contacts</h2>
        {child.contacts.length === 0 ? (
          <p className="mb-4 text-sm text-gray-700">No contacts yet.</p>
        ) : (
          <ul className="mb-6 divide-y divide-gray-100">
            {child.contacts.map((c) => (
              <li key={c.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div className="text-sm">
                  <p className="font-extrabold">{c.name} <span className="font-normal text-gray-600">— {c.relationship}</span></p>
                  <p>{c.phone}{c.email && ` · ${c.email}`}</p>
                  {c.address && <p className="text-gray-700">{c.address}</p>}
                  <p className="mt-1 flex flex-wrap gap-1">
                    {c.isParentCarer && <Tag>Parent/carer</Tag>}
                    {c.hasParentalResponsibility && <Tag>Parental responsibility</Tag>}
                    {!c.hasLegalContact && <Tag warn>No legal contact</Tag>}
                    {c.isEmergencyContact && <Tag>Emergency contact</Tag>}
                    {c.canCollect && <Tag>Can collect</Tag>}
                    {c.smartsuiteKey && <Tag>From OMG</Tag>}
                  </p>
                  <form action={setContactCanCollect.bind(null, c.id, !c.canCollect)} className="mt-2">
                    <SubmitButton className="btn-secondary min-h-9 px-3">{c.canCollect ? "Not allowed to collect" : "Allow to collect"}<span className="sr-only">: {c.name}</span></SubmitButton>
                  </form>
                  {user.setting.textAddon && (
                    <form action={setContactDailyText.bind(null, c.id, !c.dailyText)} className="mt-2 flex flex-wrap items-center gap-2">
                      <span className={`pill ${c.dailyText ? "bg-lime-100 text-lime-900" : "bg-gray-100 text-gray-700"}`}>Daily text: {c.dailyText ? "On" : "Off"}</span>
                      {ukMobile(c.phone) ? (
                        <SubmitButton className="btn-secondary min-h-9 px-3">{c.dailyText ? "Stop texts" : "Turn on (parent has agreed)"}<span className="sr-only"> for {c.name}</span></SubmitButton>
                      ) : (
                        <span className="text-gray-600">Needs a UK mobile number</span>
                      )}
                    </form>
                  )}
                </div>
                {!c.smartsuiteKey && (
                  <form action={deleteContact.bind(null, c.id)}>
                    <button className="btn-danger" type="submit" aria-label={`Remove ${c.name}`}>Remove</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
        <h3 className="mb-3 text-base font-extrabold">Add a contact</h3>
        <ContactForm action={addContact.bind(null, child.id)} />
      </section>
    </div>
  );
}

function Tag({ children, warn }: { children: React.ReactNode; warn?: boolean }) {
  return <span className={`rounded px-2 py-0.5 text-xs font-medium ${warn ? "bg-red-50 text-red-800" : "bg-gray-100 text-gray-800"}`}>{children}</span>;
}
