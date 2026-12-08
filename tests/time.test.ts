import { test } from "node:test";
import assert from "node:assert/strict";
import { localDateTime, localDay } from "../src/lib/time";

test("UK local time conversion handles BST and GMT", () => {
  assert.equal(localDateTime("2026-07-01", "08:30").toISOString(), "2026-07-01T07:30:00.000Z");
  assert.equal(localDateTime("2026-12-08", "08:30").toISOString(), "2026-12-08T08:30:00.000Z");
  assert.equal(localDay(new Date("2026-07-01T23:30:00Z")), "2026-07-02");
});
