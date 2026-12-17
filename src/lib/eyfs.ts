import type { EyfsArea } from "@prisma/client";

/** EYFS seven areas of learning and development. Prime areas first. */
export const AREAS: { key: EyfsArea; label: string; short: string; prime: boolean; chip: string }[] = [
  { key: "CL", label: "Communication and language", short: "Communication", prime: true, chip: "bg-sky-100 text-sky-900" },
  { key: "PD", label: "Physical development", short: "Physical", prime: true, chip: "bg-lime-100 text-lime-900" },
  { key: "PSED", label: "Personal, social and emotional development", short: "PSED", prime: true, chip: "bg-rose-100 text-rose-900" },
  { key: "LIT", label: "Literacy", short: "Literacy", prime: false, chip: "bg-amber-100 text-amber-900" },
  { key: "MATHS", label: "Mathematics", short: "Maths", prime: false, chip: "bg-violet-100 text-violet-900" },
  { key: "UW", label: "Understanding the world", short: "World", prime: false, chip: "bg-emerald-100 text-emerald-900" },
  { key: "EAD", label: "Expressive arts and design", short: "Arts", prime: false, chip: "bg-pink-100 text-pink-900" },
];

export const areaInfo = (key: EyfsArea) => AREAS.find((a) => a.key === key)!;

export function parseAreas(formData: FormData): EyfsArea[] {
  const picked = formData.getAll("areas").map(String);
  return AREAS.filter((a) => picked.includes(a.key)).map((a) => a.key);
}

/** Age in whole months on a given date. */
export function ageInMonths(dob: Date, on: Date = new Date()): number {
  let m = (on.getUTCFullYear() - dob.getUTCFullYear()) * 12 + on.getUTCMonth() - dob.getUTCMonth();
  if (on.getUTCDate() < dob.getUTCDate()) m--;
  return m;
}

/** EYFS progress check is done when a child is aged between two and three. */
export const dueProgressCheck = (dob: Date, on: Date = new Date()) => {
  const m = ageInMonths(dob, on);
  return m >= 24 && m < 36;
};
