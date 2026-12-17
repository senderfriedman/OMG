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
