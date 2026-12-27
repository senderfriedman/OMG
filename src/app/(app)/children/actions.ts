"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dayToDate, isValidDay } from "@/lib/time";

export type FormState = { error?: string; ok?: boolean };

const optionalDay = z
  .string()
  .trim()
  .optional()
  .refine((v) => !v || isValidDay(v), "Enter a valid date.");

const childSchema = z.object({
  firstName: z.string().trim().min(1, "Enter the child's first name."),
  lastName: z.string().trim().min(1, "Enter the child's surname."),
  dateOfBirth: z.string().trim().refine(isValidDay, "Enter the child's date of birth."),
  homeAddress: z.string().trim().min(1, "Enter the child's home address."),
  livesWith: z.string().trim().min(1, "Say who the child normally lives with."),
  keyPersonId: z.string().optional(),
  startDate: optionalDay,
  leftDate: optionalDay,
  dietaryRequirements: z.string().trim().default(""),
  allergies: z.string().trim().default(""),
  healthNotes: z.string().trim().default(""),
  collectionPassword: z.string().trim().default(""),
  knownAs: z.string().trim().default(""),
  gpName: z.string().trim().default(""),
  gpPhone: z.string().trim().default(""),
  gpAddress: z.string().trim().default(""),
  aboutChild: z.string().trim().default(""),
});

// For a child kept up to date from SmartSuite, the childminder edits only these.
const ownFieldsSchema = childSchema.pick({ keyPersonId: true, startDate: true, leftDate: true, dietaryRequirements: true, collectionPassword: true });

async function parseChild(settingId: string, formData: FormData) {
  const parsed = childSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message } as const;
  const d = parsed.data;
  let keyPersonId: string | null = null;
  if (d.keyPersonId) {
    const kp = await db.user.findFirst({ where: { id: d.keyPersonId, settingId } });
    if (!kp) return { error: "Choose a key person from your setting." } as const;
    keyPersonId = kp.id;
  }
  return {
    data: {
      firstName: d.firstName,
      lastName: d.lastName,
      dateOfBirth: dayToDate(d.dateOfBirth),
      homeAddress: d.homeAddress,
      livesWith: d.livesWith,
      keyPersonId,
      startDate: d.startDate ? dayToDate(d.startDate) : null,
      leftDate: d.leftDate ? dayToDate(d.leftDate) : null,
      dietaryRequirements: d.dietaryRequirements,
      allergies: d.allergies,
      healthNotes: d.healthNotes,
      collectionPassword: d.collectionPassword,
      knownAs: d.knownAs,
      gpName: d.gpName,
      gpPhone: d.gpPhone,
      gpAddress: d.gpAddress,
      aboutChild: d.aboutChild,
    },
  } as const;
}

async function parseOwnFields(settingId: string, formData: FormData) {
  const parsed = ownFieldsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message } as const;
  const d = parsed.data;
  let keyPersonId: string | null = null;
  if (d.keyPersonId) {
    const kp = await db.user.findFirst({ where: { id: d.keyPersonId, settingId } });
    if (!kp) return { error: "Choose a key person from your setting." } as const;
    keyPersonId = kp.id;
  }
  return {
    data: {
      keyPersonId,
      startDate: d.startDate ? dayToDate(d.startDate) : null,
      leftDate: d.leftDate ? dayToDate(d.leftDate) : null,
      dietaryRequirements: d.dietaryRequirements,
      collectionPassword: d.collectionPassword,
    },
  } as const;
}

export async function createChild(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const result = await parseChild(user.settingId, formData);
  if ("error" in result) return { error: result.error };
  const child = await db.child.create({ data: { ...result.data, settingId: user.settingId } });
  revalidatePath("/children");
  redirect(`/children/${child.id}?added=1`);
}

export async function updateChild(childId: string, _: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const existing = await db.child.findFirst({ where: { id: childId, settingId: user.settingId } });
  if (!existing) return { error: "Child not found." };
  const result = existing.smartsuiteId ? await parseOwnFields(user.settingId, formData) : await parseChild(user.settingId, formData);
  if ("error" in result) return { error: result.error };
  await db.child.update({ where: { id: childId }, data: result.data });
  revalidatePath("/children");
  redirect(`/children/${childId}`);
}

const contactSchema = z.object({
  name: z.string().trim().min(1, "Enter the contact's name."),
  relationship: z.string().trim().min(1, "Enter their relationship to the child."),
  phone: z.string().trim().min(1, "Enter a phone number."),
  email: z.string().trim().default(""),
  address: z.string().trim().default(""),
});

export async function addContact(childId: string, _: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const child = await db.child.findFirst({ where: { id: childId, settingId: user.settingId } });
  if (!child) return { error: "Child not found." };
  const parsed = contactSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const flag = (k: string) => formData.get(k) === "on";
  const isParentCarer = flag("isParentCarer");
  if (isParentCarer && !parsed.data.address) return { error: "Enter the address for a parent or carer." };
  const count = await db.contact.count({ where: { childId } });
  await db.contact.create({
    data: {
      ...parsed.data,
      childId,
      isParentCarer,
      hasParentalResponsibility: flag("hasParentalResponsibility"),
      hasLegalContact: flag("hasLegalContact"),
      isEmergencyContact: flag("isEmergencyContact"),
      canCollect: flag("canCollect"),
      sortOrder: count,
    },
  });
  revalidatePath(`/children/${childId}`);
  return { ok: true };
}

export async function deleteContact(contactId: string) {
  const user = await requireUser();
  const contact = await db.contact.findFirst({ where: { id: contactId, child: { settingId: user.settingId } } });
  if (!contact || contact.smartsuiteKey) return; // contacts from OMG's records come back at the next check
  await db.contact.delete({ where: { id: contactId } });
  revalidatePath(`/children/${contact.childId}`);
}

// Turns the daily summary text on or off for one contact (the parent has agreed).
export async function setContactDailyText(contactId: string, on: boolean) {
  const user = await requireUser();
  const contact = await db.contact.findFirst({ where: { id: contactId, child: { settingId: user.settingId } }, select: { id: true, childId: true } });
  if (!contact) return;
  await db.contact.update({ where: { id: contact.id }, data: { dailyText: on } });
  revalidatePath(`/children/${contact.childId}`);
}

/** The childminder confirms who may collect (contacts from SmartSuite arrive without this). */
export async function setContactCanCollect(contactId: string, on: boolean) {
  const user = await requireUser();
  const contact = await db.contact.findFirst({ where: { id: contactId, child: { settingId: user.settingId } }, select: { id: true, childId: true } });
  if (!contact) return;
  await db.contact.update({ where: { id: contact.id }, data: { canCollect: on } });
  revalidatePath(`/children/${contact.childId}`);
}
