/**
 * How SmartSuite records become app records. Pure functions, so they can be tested.
 * Field slugs and option codes come from OMG's SmartSuite workspace
 * (OMG — Operations Management solution).
 */

export const TABLES = {
  clients: "6acadc2a8f21ed2bbf1378e9",
  onboarding: "6acc0d0bdfa6f7a8be197223",
  children: "6ada110ca92ca3f87814415f",
  funding: "6acae4a6d7c900ac6b6201c1",
} as const;

// Children Records
const C = {
  preferredName: "sbae38143f", dob: "sffbe39053", address: "s2dc5df5e1", setting: "sf68e0b246", onboarding: "s5d411542a",
  motherName: "s1c50eb81c", motherPhone: "s76fcfc7cd", motherEmail: "s2ffcb7ef6",
  fatherName: "sd3efe7a5e", fatherPhone: "sbd7f103c1", fatherEmail: "s95ee924ae",
  livesWith: "s5877a664d",
  ec1Name: "sfccdfde91", ec1Rel: "se25f43c8e", ec1Phone: "secaaba16f",
  ec2Name: "se95b3c6a3", ec2Rel: "s31568b4a9", ec2Phone: "sc98f5a844",
  gpName: "s24c5a6843", gpAddress: "sd7d64bf06", gpPhone: "sb026c7590",
  allergies: "s220ab1bb4", allergyDetails: "sf63b5cc07",
  medical: "s23389b137", medicalDetails: "s2b3f398c4",
  medication: "s498ec1745", medicationDetails: "s66215d257",
  collection: "s974fa54e9", funding: "s840598bbd", approvedOn: "s3e62c11b2",
} as const;
const LIVES_WITH: Record<string, string> = { FTrUQ: "Both parents", Nwca6: "Mother", ZxAg5: "Father" };
const YES = { allergies: "XQgro", medical: "nH07Z", medication: "DOhs8" };

// Parent Onboarding
const P = {
  firstName: "sf269772b3", surname: "s81309d156", responsibility: "s4cf4c039b",
  interests: "s0e491599d", settling: "s8b52e9837", callsParents: "s9fb982798", language: "s99b59a9f6", sibling: "sf39858aa7",
} as const;
const RESPONSIBILITY: Record<string, { mother: boolean; father: boolean }> = {
  "0TH5k": { mother: true, father: true }, Y4GpB: { mother: true, father: false }, chQB5: { mother: false, father: true },
};
const LANGUAGE: Record<string, string> = { j71X2: "Yiddish", QCZvn: "English" };

// Clients & Settings and Funding Records
export const CLIENT = { status: "sfaedf0673", email: "sa5472ac1d" } as const;
export const CLIENT_STATUS: Record<string, string> = { w0oml: "Lead", e2KHr: "Onboarding", jwHk0: "Active", FXgOy: "On hold", wKqte: "Closed" };
const FUNDING_PERIOD = "s84c84c4e7";
export const FUNDING_TERMS: Record<string, string> = { wIDed: "Autumn 2026", pkGXE: "Spring 2027", FDPU9: "Summer 2027" };

type Rec = { id: string; title?: string; [k: string]: unknown };

/** Any SmartSuite value as plain text: strings, phone and email lists, select values with "other" text. */
export function text(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string") return v.trim();
  if (typeof v === "number") return String(v);
  if (Array.isArray(v)) return v.map(text).filter(Boolean).join(", ");
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    for (const k of ["sys_title", "phone_number", "value", "html", "data", "date"]) if (typeof o[k] === "string" && o[k]) return (o[k] as string).trim();
  }
  return "";
}

/** A SmartSuite date ({ date: "2026-09-01T00:00:00Z" } or a plain string) as YYYY-MM-DD. */
export function day(v: unknown): string | null {
  const raw = typeof v === "string" ? v : v && typeof v === "object" ? (v as { date?: unknown }).date : null;
  if (typeof raw !== "string") return null;
  const m = raw.match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : null;
}

/** The first phone number in a SmartSuite phone field. */
export function phone(v: unknown): string {
  const first = Array.isArray(v) ? v[0] : v;
  return text(first);
}

/** IDs in a linked-record field. */
export function links(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

/** A select value's code (SmartSuite may send the code or { value: code }). */
function code(v: unknown): string {
  if (typeof v === "string") return v;
  if (v && typeof v === "object" && typeof (v as { value?: unknown }).value === "string") return (v as { value: string }).value;
  return "";
}

export type MappedContact = {
  key: "mother" | "father" | "ec1" | "ec2"; name: string; relationship: string; phone: string; email: string; address: string;
  isParentCarer: boolean; hasParentalResponsibility: boolean; isEmergencyContact: boolean;
};

export type MappedChild = {
  firstName: string; lastName: string; knownAs: string; dateOfBirth: string | null; homeAddress: string; livesWith: string;
  allergies: string; healthNotes: string; gpName: string; gpPhone: string; gpAddress: string; aboutChild: string; collectionNote: string;
  contacts: MappedContact[];
};

const lines = (pairs: [string, string][]) => pairs.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n");

/** A Children Record (with its Parent Onboarding, if any) as the app's child and contacts. */
export function mapChild(c: Rec, onboarding?: Rec | null): MappedChild {
  const title = text(c.title);
  const parts = title.split(/\s+/);
  const firstName = text(onboarding?.[P.firstName]) || parts[0] || "";
  const lastName = text(onboarding?.[P.surname]) || parts.slice(1).join(" ") || "";
  const address = text(c[C.address]);
  const pr = RESPONSIBILITY[code(onboarding?.[P.responsibility])] ?? { mother: false, father: false };
  const yes = (field: string, yesCode: string) => code(c[field]) === yesCode;

  const allergies = yes(C.allergies, YES.allergies) ? text(c[C.allergyDetails]) || "Yes (details not given)" : "";
  const healthNotes = lines([
    ["Medical conditions", yes(C.medical, YES.medical) ? text(c[C.medicalDetails]) || "Yes (details not given)" : ""],
    ["Medication", yes(C.medication, YES.medication) ? text(c[C.medicationDetails]) || "Yes (details not given)" : ""],
  ]);
  const languageCode = code(onboarding?.[P.language]);
  const aboutChild = lines([
    ["Interests", text(onboarding?.[P.interests])],
    ["Settling in", text(onboarding?.[P.settling])],
    ["Calls their parents", text(onboarding?.[P.callsParents])],
    ["Home language", LANGUAGE[languageCode] ?? text(onboarding?.[P.language])],
    ["Sibling position", text(onboarding?.[P.sibling])],
  ]);

  const contacts: MappedContact[] = [];
  const parent = (key: "mother" | "father", rel: string, name: string, ph: string, email: string, hasPr: boolean) => {
    if (name) contacts.push({ key, name, relationship: rel, phone: ph, email, address, isParentCarer: true, hasParentalResponsibility: hasPr, isEmergencyContact: false });
  };
  parent("mother", "Mother", text(c[C.motherName]), phone(c[C.motherPhone]), text(c[C.motherEmail]), pr.mother);
  parent("father", "Father", text(c[C.fatherName]), phone(c[C.fatherPhone]), text(c[C.fatherEmail]), pr.father);
  const ec = (key: "ec1" | "ec2", name: string, rel: string, ph: string) => {
    if (name) contacts.push({ key, name, relationship: rel || "Emergency contact", phone: ph, email: "", address: "", isParentCarer: false, hasParentalResponsibility: false, isEmergencyContact: true });
  };
  ec("ec1", text(c[C.ec1Name]), text(c[C.ec1Rel]), phone(c[C.ec1Phone]));
  ec("ec2", text(c[C.ec2Name]), text(c[C.ec2Rel]), phone(c[C.ec2Phone]));

  return {
    firstName, lastName, knownAs: text(c[C.preferredName]), dateOfBirth: day(c[C.dob]), homeAddress: address,
    livesWith: LIVES_WITH[code(c[C.livesWith])] ?? "", allergies, healthNotes,
    gpName: text(c[C.gpName]), gpPhone: phone(c[C.gpPhone]), gpAddress: text(c[C.gpAddress]),
    aboutChild, collectionNote: text(c[C.collection]), contacts,
  };
}

export const childSettingId = (c: Rec) => links(c[C.setting])[0] ?? null;
export const childOnboardingId = (c: Rec) => links(c[C.onboarding])[0] ?? null;

const addDays = (d: string, n: number) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
export const RELEASE_DAYS_BEFORE = 3;

/**
 * Which term a child starts in, and the day they appear in the app (3 days before it).
 * The term comes from the child's Funding Record; otherwise it's the first term starting
 * on or after OMG approved the onboarding (or today, if there's no approval date).
 */
export function releaseFor(c: Rec, fundingById: Map<string, Rec>, terms: { name: string; start: string }[], today: string) {
  const sorted = [...terms].sort((a, b) => a.start.localeCompare(b.start));
  const fundedTerms = links(c[C.funding])
    .map((id) => FUNDING_TERMS[code(fundingById.get(id)?.[FUNDING_PERIOD])])
    .map((name) => sorted.find((t) => t.name === name))
    .filter((t): t is { name: string; start: string } => !!t);
  const from = day(c[C.approvedOn]) ?? today;
  const term = fundedTerms[0] ?? sorted.find((t) => t.start >= from) ?? null;
  if (!term) return { term: null, releaseOn: null, due: false };
  const releaseOn = addDays(term.start, -RELEASE_DAYS_BEFORE);
  return { term: term.name, releaseOn, due: today >= releaseOn };
}
