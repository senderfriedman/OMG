import "server-only";
import { cache } from "react";
import { db } from "./db";
import { ageInMonths } from "./eyfs";
import { addDays, dayToDate, localDay } from "./time";
import { evaluateChecklist, scoreItems, type Item } from "./readiness";

const DAY = 86_400_000;

const shortName = (c: { firstName: string; lastName: string }) => `${c.firstName} ${c.lastName.charAt(0)}`.trim();
const list = (names: string[]) => (names.length > 4 ? `${names.slice(0, 4).join(", ")} and ${names.length - 4} more` : names.join(", "));

/** Readiness for one setting, from its records and its checklist answers. Cached per request. */
export const loadReadiness = cache(async (settingId: string) => {
  const now = new Date();
  const today = localDay(now);
  const since30 = dayToDate(addDays(today, -30));
  const since90 = new Date(now.getTime() - 90 * DAY);
  const since365 = new Date(now.getTime() - 365 * DAY);

  const [children, openVisits, visitCount, uninformedDoses, doseCount, uninformedAccidents, accidentCount, seriousOpen, seriousCount, saved] =
    await Promise.all([
      db.child.findMany({
        where: { settingId, leftDate: null },
        select: {
          firstName: true, lastName: true, dateOfBirth: true, homeAddress: true, livesWith: true, collectionPassword: true,
          contacts: { select: { hasParentalResponsibility: true, isEmergencyContact: true, canCollect: true } },
          _count: { select: { progressChecks: true } },
        },
      }),
      db.attendance.count({ where: { settingId, day: { gte: since30, lt: dayToDate(today) }, signOutAt: null } }),
      db.attendance.count({ where: { settingId, day: { gte: since30, lt: dayToDate(today) } } }),
      db.medicineDose.count({ where: { settingId, givenAt: { gte: since90 }, parentInformedAt: null } }),
      db.medicineDose.count({ where: { settingId, givenAt: { gte: since90 } } }),
      db.accident.count({ where: { settingId, occurredAt: { gte: since90 }, parentInformedAt: null } }),
      db.accident.count({ where: { settingId, occurredAt: { gte: since90 } } }),
      db.accident.count({ where: { settingId, serious: true, occurredAt: { gte: since365 }, OR: [{ ofstedNotifiedAt: null }, { agencyNotifiedAt: null }] } }),
      db.accident.count({ where: { settingId, serious: true, occurredAt: { gte: since365 } } }),
      db.readinessCheck.findMany({ where: { settingId }, select: { key: true, done: true, date: true } }),
    ]);

  const items: Item[] = [];
  const none = children.length === 0;

  const incomplete = children.filter(
    (c) => !c.homeAddress.trim() || !c.livesWith.trim() || !c.contacts.some((x) => x.hasParentalResponsibility) || !c.contacts.some((x) => x.isEmergencyContact),
  );
  items.push({
    key: "child_records", area: "Children's welfare and wellbeing", source: "records", weight: 3, href: "/children",
    title: "Child records complete",
    status: none ? "na" : incomplete.length ? "gap" : "ok",
    detail: incomplete.length
      ? `Missing home address, who they live with, a parent with parental responsibility or an emergency contact: ${list(incomplete.map(shortName))}.`
      : undefined,
  });

  const noCollector = children.filter((c) => !c.collectionPassword.trim() && !c.contacts.some((x) => x.canCollect));
  items.push({
    key: "collection", area: "Safeguarding", source: "records", weight: 3, href: "/children",
    title: "Who may collect each child",
    status: none ? "na" : noCollector.length ? "gap" : "ok",
    detail: noCollector.length ? `No one is named to collect, and there is no collection password: ${list(noCollector.map(shortName))}.` : undefined,
  });

  items.push({
    key: "register", area: "Leadership and governance", source: "records", weight: 2, href: "/records",
    title: "Daily register complete",
    status: visitCount === 0 ? "na" : openVisits ? "gap" : "ok",
    detail: openVisits ? `${openVisits} ${openVisits === 1 ? "child was" : "children were"} not signed out on an earlier day in the last 30 days. The childminder can correct this in Daily records.` : undefined,
  });

  items.push({
    key: "medicine_informed", area: "Children's welfare and wellbeing", source: "records", weight: 2, href: "/medicines",
    title: "Parents told about medicine given",
    status: doseCount === 0 ? "na" : uninformedDoses ? "gap" : "ok",
    detail: uninformedDoses ? `${uninformedDoses} ${uninformedDoses === 1 ? "dose" : "doses"} in the last 90 days not marked as shared with the parent.` : undefined,
  });

  items.push({
    key: "accident_informed", area: "Children's welfare and wellbeing", source: "records", weight: 2, href: "/accidents",
    title: "Parents told about accidents",
    status: accidentCount === 0 ? "na" : uninformedAccidents ? "gap" : "ok",
    detail: uninformedAccidents ? `${uninformedAccidents} ${uninformedAccidents === 1 ? "accident" : "accidents"} in the last 90 days not marked as shared with the parent.` : undefined,
  });

  items.push({
    key: "serious_notified", area: "Safeguarding", source: "records", weight: 3, href: "/accidents",
    title: "Serious incidents notified",
    status: seriousCount === 0 ? "na" : seriousOpen ? "gap" : "ok",
    detail: seriousOpen ? `${seriousOpen} serious ${seriousOpen === 1 ? "incident has" : "incidents have"} no record of notifying Ofsted (within 14 days) and the local child protection agency.` : undefined,
  });

  const inWindow = children.filter((c) => {
    const m = ageInMonths(c.dateOfBirth, now);
    return m >= 24 && m < 36;
  });
  const overdue = inWindow.filter((c) => c._count.progressChecks === 0 && ageInMonths(c.dateOfBirth, now) >= 33);
  const dueSoon = inWindow.filter((c) => c._count.progressChecks === 0 && ageInMonths(c.dateOfBirth, now) < 33);
  items.push({
    key: "progress_check", area: "Curriculum and teaching", source: "records", weight: 2, href: "/development",
    title: "Progress check at age two",
    status: inWindow.length === 0 ? "na" : overdue.length ? "gap" : "ok",
    detail: overdue.length
      ? `Turning three soon with no progress check recorded: ${list(overdue.map(shortName))}. If another setting did it, record it here.`
      : dueSoon.length
        ? `Due before they turn three: ${list(dueSoon.map(shortName))}.`
        : undefined,
  });

  items.push(...evaluateChecklist(saved, now));
  return scoreItems(items);
});
