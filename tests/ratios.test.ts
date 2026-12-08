import { test } from "node:test";
import assert from "node:assert/strict";
import { checkRatios, isYoungChild } from "../src/lib/ratios";
import { localDateTime, localDay } from "../src/lib/time";

const d = (s: string) => new Date(`${s}T00:00:00Z`);
const on = d("2026-12-08");

test("young child until 1 September following fifth birthday", () => {
  assert.equal(isYoungChild(d("2021-12-01"), on), true); // turns 5 Dec 2026 → young until 1 Sep 2027
  assert.equal(isYoungChild(d("2021-03-01"), on), false); // turned 5 Mar 2026 → stopped 1 Sep 2026
  assert.equal(isYoungChild(d("2021-09-01"), d("2026-09-01")), true); // 5th birthday on 1 Sep → until next 1 Sep
});

test("one adult: 6 under 8, 3 young, 1 under 1", () => {
  const baby = d("2026-06-01"), toddler = d("2024-01-01"), school = d("2019-01-01");
  assert.deepEqual(checkRatios(1, [baby, toddler, toddler, school, school, school], on).issues, []);
  assert.equal(checkRatios(1, [baby, baby], on).issues.length, 1); // 2 under 1 breaks only the under-1 limit
  assert.equal(checkRatios(1, [toddler, toddler, toddler, toddler], on).issues.length, 1);
  assert.equal(checkRatios(1, Array(7).fill(school), on).issues.length, 1);
  assert.deepEqual(checkRatios(2, [baby, baby, toddler, toddler, toddler, toddler], on).issues, []);
  assert.equal(checkRatios(0, [school], on).issues.length, 1);
  assert.deepEqual(checkRatios(1, [d("2016-01-01")], on).issues, []); // 10-year-old not counted
});

test("UK local time conversion handles BST and GMT", () => {
  assert.equal(localDateTime("2026-07-01", "08:30").toISOString(), "2026-07-01T07:30:00.000Z");
  assert.equal(localDateTime("2026-12-08", "08:30").toISOString(), "2026-12-08T08:30:00.000Z");
  assert.equal(localDay(new Date("2026-07-01T23:30:00Z")), "2026-07-02");
});
