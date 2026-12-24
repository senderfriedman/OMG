import "server-only";
import type { RiskArea } from "@prisma/client";
import { db } from "@/lib/db";

export const AREAS: { value: RiskArea; label: string; icon: string }[] = [
  { value: "INDOORS", label: "Indoors", icon: "🏠" },
  { value: "OUTDOORS", label: "Outdoors", icon: "🌳" },
  { value: "OUTINGS", label: "Outings", icon: "🚶" },
];
export const areaLabel = (a: RiskArea) => AREAS.find((x) => x.value === a)?.label ?? a;
export const parseArea = (v: FormDataEntryValue | null): RiskArea | null =>
  AREAS.some((a) => a.value === v) ? (v as RiskArea) : null;

export const LABEL_MAX = 200;
export const ACTION_MAX = 500;
export const NOTES_MAX = 2000;

// A starting list for a childminder's home. Each setting can change, add or remove items.
const DEFAULT_ITEMS: [RiskArea, string][] = [
  ["INDOORS", "Floors and walkways clear of trip hazards"],
  ["INDOORS", "Stair gates in place and closed"],
  ["INDOORS", "Sockets, trailing cables and blind cords out of children's reach"],
  ["INDOORS", "Cleaning products, medicines, sharp items and bags locked away or out of reach"],
  ["INDOORS", "Smoke alarm tested and working; fire exits clear"],
  ["INDOORS", "Front door secure; doors to unsafe rooms closed"],
  ["INDOORS", "Toys clean, safe and suitable for the children's ages (small parts away from under-3s)"],
  ["INDOORS", "Rooms at a comfortable temperature and well ventilated"],
  ["INDOORS", "Sleep area safe and clear"],
  ["INDOORS", "Hot drinks, kettle, cooker and other appliances out of reach"],
  ["OUTDOORS", "Garden gate locked and fences secure"],
  ["OUTDOORS", "Garden checked for animal mess, litter, sharp objects and fungi"],
  ["OUTDOORS", "Play equipment safe and in good repair"],
  ["OUTDOORS", "Ponds, water butts and paddling pools covered or emptied"],
  ["OUTDOORS", "No poisonous or harmful plants within reach"],
  ["OUTDOORS", "Sun, heat or cold precautions in place for today's weather"],
  ["OUTINGS", "Outing planned: route, first aid kit, mobile phone, parents' contact numbers and children's medication"],
];

/** The setting's active check list, seeded with the starting list the first time. */
export async function loadRiskItems(settingId: string) {
  const count = await db.riskCheckItem.count({ where: { settingId } });
  if (count === 0) {
    await db.riskCheckItem.createMany({
      data: DEFAULT_ITEMS.map(([area, label], i) => ({ settingId, area, label, sortOrder: i })),
    });
  }
  return db.riskCheckItem.findMany({ where: { settingId }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
}
