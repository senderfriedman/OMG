import "server-only";
import { redirect } from "next/navigation";
import type { CaseStatus, CaseType } from "@prisma/client";
import { requireUser, type CurrentUser } from "./auth";

export const SUBJECT_MAX = 150;
export const MESSAGE_MAX = 5000;

/** OMG team members are the signed-in users whose email is listed in SUPPORT_TEAM_EMAILS. */
export function isSupportTeam(email: string): boolean {
  const list = (process.env.SUPPORT_TEAM_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}

export async function requireSupportTeam(): Promise<CurrentUser> {
  const user = await requireUser();
  if (!isSupportTeam(user.email)) redirect("/register");
  return user;
}

export const TYPE_LABEL: Record<CaseType, string> = { PROBLEM: "Problem", FEATURE: "Feature request", GENERAL: "General" };
export const STATUS_LABEL: Record<CaseStatus, string> = { OPEN: "Open", IN_PROGRESS: "In progress", CLOSED: "Closed" };
export const STATUS_CLASS: Record<CaseStatus, string> = {
  OPEN: "bg-sky-100 text-sky-900",
  IN_PROGRESS: "bg-amber-100 text-amber-900",
  CLOSED: "bg-gray-200 text-gray-800",
};

export function parseType(v: FormDataEntryValue | null): CaseType | null {
  return v === "PROBLEM" || v === "FEATURE" || v === "GENERAL" ? v : null;
}
export function parseStatus(v: FormDataEntryValue | null): CaseStatus | null {
  return v === "OPEN" || v === "IN_PROGRESS" || v === "CLOSED" ? v : null;
}
