import type { InformMethod } from "@prisma/client";

export const INFORM_METHODS: { value: InformMethod; label: string }[] = [
  { value: "IN_PERSON", label: "In person" },
  { value: "PHONE", label: "Phone call" },
  { value: "MESSAGE", label: "Message / email" },
];

export const informLabel = (m: InformMethod | null | undefined) => INFORM_METHODS.find((x) => x.value === m)?.label ?? "";

export function parseInformMethod(v: FormDataEntryValue | null): InformMethod | null {
  return INFORM_METHODS.find((x) => x.value === v)?.value ?? null;
}
