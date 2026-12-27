import type { DaySession } from "@prisma/client";

// The two parts of the day the planner is split into.
export const SESSIONS: { key: DaySession; label: string; icon: string }[] = [
  { key: "MORNING", label: "Morning", icon: "☀️" },
  { key: "AFTERNOON", label: "Afternoon", icon: "🌤️" },
];

export const isSession = (v: unknown): v is DaySession => v === "MORNING" || v === "AFTERNOON";
export const sessionOrder = (s: DaySession) => (s === "MORNING" ? 0 : 1);
