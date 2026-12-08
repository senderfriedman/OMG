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
