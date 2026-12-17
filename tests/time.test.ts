import { test } from "node:test";
import assert from "node:assert/strict";
import { localDateTime, localDay } from "../src/lib/time";

test("UK local time conversion handles BST and GMT", () => {
  assert.equal(localDateTime("2026-07-01", "08:30").toISOString(), "2026-07-01T07:30:00.000Z");
  assert.equal(localDateTime("2026-12-08", "08:30").toISOString(), "2026-12-08T08:30:00.000Z");
  assert.equal(localDay(new Date("2026-07-01T23:30:00Z")), "2026-07-02");
});

import { parseLocalInput } from "../src/lib/time";
import { ofstedDeadline } from "../src/app/(app)/accidents/deadline";

test("datetime-local input is read as UK time", () => {
  assert.equal(parseLocalInput("2026-07-01T10:15")?.toISOString(), "2026-07-01T09:15:00.000Z");
  assert.equal(parseLocalInput("not a date"), null);
});

test("Ofsted notification deadline is 14 days after the incident", () => {
  assert.equal(ofstedDeadline(new Date("2026-12-01T10:00:00Z")).toISOString(), "2026-12-15T10:00:00.000Z");
});

import { weekDays, weekStart } from "../src/lib/time";
import { ageInMonths, dueProgressCheck } from "../src/lib/eyfs";

test("weeks run Monday to Friday", () => {
  assert.equal(weekStart("2026-12-17"), "2026-12-14"); // Thursday → Monday
  assert.equal(weekStart("2026-12-20"), "2026-12-14"); // Sunday → previous Monday
  assert.equal(weekStart("2026-12-14"), "2026-12-14");
  assert.deepEqual(weekDays("2026-12-31"), ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01"]);
});

test("progress check at two is due between 24 and 36 months", () => {
  const on = new Date("2026-12-17T00:00:00Z");
  assert.equal(ageInMonths(new Date("2024-12-17T00:00:00Z"), on), 24);
  assert.equal(dueProgressCheck(new Date("2024-12-18T00:00:00Z"), on), false); // 23 months
  assert.equal(dueProgressCheck(new Date("2024-09-01T00:00:00Z"), on), true);
  assert.equal(dueProgressCheck(new Date("2023-12-17T00:00:00Z"), on), false); // 36 months
});

import { CHECKLIST, evaluateChecklist, scoreItems, type Item } from "../src/lib/readiness";

test("readiness: unanswered checklist counts as gaps and fails safeguarding", () => {
  const r = scoreItems(evaluateChecklist([], new Date("2026-12-17T12:00:00Z")));
  assert.equal(r.percent, 0);
  assert.equal(r.safeguardingMet, false);
  assert.equal(r.band.key, "attention");
});

test("readiness: all done scores 100 and looks good; old first aid is a safeguarding gap", () => {
  const today = new Date("2026-12-17T12:00:00Z");
  const all = CHECKLIST.map((d) => ({ key: d.key, done: true, date: null }));
  const good = scoreItems(evaluateChecklist(all, today));
  assert.equal(good.percent, 100);
  assert.equal(good.band.key, "good");
  const oldAid = all.map((s) => (s.key === "first_aid" ? { ...s, date: new Date("2023-01-01") } : s));
  const r = scoreItems(evaluateChecklist(oldAid, today));
  assert.equal(r.safeguardingMet, false);
  assert.equal(r.band.key, "attention");
  assert.ok(r.percent > 90, "percentage stays high but the band is held at Needs attention");
  const lapsed = all.map((s) => (s.key === "insurance" ? { ...s, date: new Date("2026-12-01") } : s));
  assert.equal(scoreItems(evaluateChecklist(lapsed, today)).items.find((i) => i.key === "insurance")?.status, "gap");
});

test("readiness: not-applicable items are left out of the percentage", () => {
  const base = { area: "Leadership and governance" as const, title: "x", weight: 2, source: "records" as const };
  const items: Item[] = [{ ...base, key: "a", status: "ok" }, { ...base, key: "b", status: "na" }];
  assert.equal(scoreItems(items).percent, 100);
});
