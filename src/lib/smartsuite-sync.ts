import "server-only";
import { db } from "@/lib/db";
import { dayToDate, localDay } from "@/lib/time";
import { listRecords, smartsuiteConfigured, type SsRecord } from "@/lib/smartsuite";
import { TABLES, childOnboardingId, childSettingId, mapChild, releaseFor, type MappedChild } from "@/lib/smartsuite-map";

export type Waiting = { recordId: string; name: string; settingName: string; term: string | null; releaseOn: string | null; reason: string; added?: boolean };
export type SyncResult = { created: number; updated: number; waiting: Waiting[]; errors: number; ranAt: Date };

let running: Promise<SyncResult> | null = null;
let last: SyncResult | null = null;
/** The latest run's result since the server started (for the waiting list). */
export const lastSync = () => last;

/**
 * Brings children from SmartSuite's Children Records into linked settings.
 * A new child is created 3 days before their first term (or straight away when OMG
 * releases them early); after that, the copied details follow SmartSuite on every run.
 * Nothing is ever deleted here.
 */
export function syncChildren(opts: { release?: string } = {}): Promise<SyncResult> {
  if (running && !opts.release) return running;
  const job = run(opts).finally(() => { if (running === job) running = null; });
  if (!opts.release) running = job;
  return job;
}

async function run({ release }: { release?: string }): Promise<SyncResult> {
  const result: SyncResult = { created: 0, updated: 0, waiting: [], errors: 0, ranAt: new Date() };
  if (!smartsuiteConfigured()) throw new Error("SmartSuite isn't connected yet: add SMARTSUITE_API_KEY and SMARTSUITE_WORKSPACE_ID in Render.");

  const [children, onboarding, funding, settings, terms] = await Promise.all([
    listRecords(TABLES.children),
    listRecords(TABLES.onboarding),
    listRecords(TABLES.funding),
    db.setting.findMany({ where: { smartsuiteId: { not: null } }, select: { id: true, name: true, smartsuiteId: true } }),
    db.term.findMany(),
  ]);
  const onboardingById = new Map(onboarding.map((r) => [r.id, r]));
  const fundingById = new Map(funding.map((r) => [r.id, r]));
  const settingBySs = new Map(settings.map((s) => [s.smartsuiteId!, s]));
  const termList = terms.map((t) => ({ name: t.name, start: t.startDate.toISOString().slice(0, 10) }));
  const today = localDay();
  const existing = new Map(
    (await db.child.findMany({ where: { smartsuiteId: { in: children.map((c) => c.id) } }, select: { id: true, smartsuiteId: true, settingId: true } }))
      .map((c) => [c.smartsuiteId!, c]),
  );

  for (const rec of children) {
    if (release && rec.id !== release) continue;
    const ssSetting = childSettingId(rec);
    const setting = ssSetting ? settingBySs.get(ssSetting) : undefined;
    const mapped = mapChild(rec, onboardingById.get(childOnboardingId(rec) ?? "") ?? null);
    const name = `${mapped.firstName} ${mapped.lastName}`.trim() || "(no name)";
    try {
      const found = existing.get(rec.id);
      if (found) {
        await updateChild(found.id, mapped);
        result.updated++;
        continue;
      }
      if (!setting) {
        result.waiting.push({ recordId: rec.id, name, settingName: "", term: null, releaseOn: null, reason: "Its setting isn't linked to an app account yet." });
        continue;
      }
      const problem = missing(mapped);
      if (problem) {
        result.waiting.push({ recordId: rec.id, name, settingName: setting.name, term: null, releaseOn: null, reason: problem });
        await log(rec.id, setting.id, "SKIPPED", problem);
        continue;
      }
      const r = releaseFor(rec, fundingById, termList, today);
      if (!r.due && release !== rec.id) {
        result.waiting.push({ recordId: rec.id, name, settingName: setting.name, term: r.term, releaseOn: r.releaseOn, reason: r.term ? "Waiting for 3 days before term." : "No term start date fits: add term dates." });
        continue;
      }
      await createChild(setting.id, rec.id, mapped);
      result.created++;
      await log(rec.id, setting.id, "CREATED", release ? "Released early by the OMG team." : `Due for ${r.term}.`);
    } catch (e) {
      result.errors++;
      await log(rec.id, setting?.id ?? null, "ERROR", e instanceof Error ? e.message.slice(0, 300) : "Unknown error");
    }
  }
  if (!release) last = result;
  else if (result.created && last) last.waiting = last.waiting.map((w) => (w.recordId === release ? { ...w, added: true } : w));
  if (!release) await log("", null, "RUN", `${result.created} added, ${result.updated} kept up to date, ${result.waiting.length} waiting, ${result.errors} failed.`);
  return result;
}

function missing(m: MappedChild) {
  if (!m.firstName || !m.lastName) return "The child's name is missing in SmartSuite.";
  if (!m.dateOfBirth) return "The date of birth is missing in SmartSuite.";
  return null;
}

// The fields SmartSuite keeps up to date. Start date, key person, dietary needs, collection
// password, photo and who may collect belong to the childminder and are never touched.
function managed(m: MappedChild) {
  return {
    firstName: m.firstName, lastName: m.lastName, knownAs: m.knownAs,
    ...(m.dateOfBirth ? { dateOfBirth: dayToDate(m.dateOfBirth) } : {}),
    homeAddress: m.homeAddress || "Not recorded", livesWith: m.livesWith || "Not recorded",
    allergies: m.allergies, healthNotes: m.healthNotes,
    gpName: m.gpName, gpPhone: m.gpPhone, gpAddress: m.gpAddress, aboutChild: m.aboutChild, collectionNote: m.collectionNote,
    smartsuiteSyncedAt: new Date(),
  };
}

const contactData = (c: MappedChild["contacts"][number]) => ({
  name: c.name, relationship: c.relationship, phone: c.phone || "Not given", email: c.email, address: c.address,
  isParentCarer: c.isParentCarer, hasParentalResponsibility: c.hasParentalResponsibility, isEmergencyContact: c.isEmergencyContact,
});

async function createChild(settingId: string, recordId: string, m: MappedChild) {
  await db.child.create({
    data: {
      ...managed(m), dateOfBirth: dayToDate(m.dateOfBirth!), settingId, smartsuiteId: recordId,
      contacts: { create: m.contacts.map((c, i) => ({ ...contactData(c), smartsuiteKey: c.key, sortOrder: i })) },
    },
  });
}

async function updateChild(childId: string, m: MappedChild) {
  await db.$transaction(async (tx) => {
    await tx.child.update({ where: { id: childId }, data: managed(m) });
    const count = await tx.contact.count({ where: { childId } });
    for (const [i, c] of m.contacts.entries()) {
      await tx.contact.upsert({
        where: { childId_smartsuiteKey: { childId, smartsuiteKey: c.key } },
        create: { ...contactData(c), childId, smartsuiteKey: c.key, sortOrder: count + i },
        update: contactData(c), // keeps "can collect" and daily texts as the childminder set them
      });
    }
  });
}

async function log(recordId: string, settingId: string | null, result: string, message: string) {
  await db.syncLog.create({ data: { recordId, settingId, result, message } }).catch(() => {});
}

/** The clients in SmartSuite, for linking app accounts. */
export async function smartsuiteClients(): Promise<SsRecord[]> {
  return listRecords(TABLES.clients);
}
