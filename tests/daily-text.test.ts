import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDailyText, smsParts, ukMobile, senderName, toSmsAlphabet } from "../src/lib/daily-text";

test("UK mobiles are recognised in common formats", () => {
  assert.equal(ukMobile("07700 900123"), "447700900123");
  assert.equal(ukMobile("+44 7700 900123"), "447700900123");
  assert.equal(ukMobile("+44 (0)7700 900123"), "447700900123");
  assert.equal(ukMobile("07700 90012"), null); // too short
  assert.equal(ukMobile("01632 960123"), null); // landline
});

test("sender name follows the provider's rules", () => {
  assert.equal(senderName("", "Little Acorns Childminding"), "LittleAcorn");
  assert.equal(senderName("Sam's Tots!", "x"), "SamsTots");
  assert.equal(senderName("", "12"), "Childminder");
});

test("summary has meals, sleep and accidents, in the cheap SMS alphabet", () => {
  const body = buildDailyText({
    childFirstName: "Ava", settingName: "Little Acorns 🌳",
    meals: [{ meal: "LUNCH", food: "Pasta bake – veggie", amount: "most" }, { meal: "TEA", food: "Fruit", amount: "all" }],
    sleeps: [{ start: "12:40", end: "13:55", minutes: 75 }],
    accidents: [{ time: "10:15", injury: "Small graze on left knee", firstAid: "Cleaned, plaster" }],
    signedOutAt: "17:10 by Priya Patel",
    settingPhone: "07700 900456",
  });
  assert.ok(body.endsWith("\nQuestions? Call us on 07700 900456. Please don't reply to this text."));
  assert.match(body, /Ate: Pasta bake - veggie \(most\), Fruit \(all\)/);
  assert.match(body, /Slept: 12:40-13:55 \(1h 15m\)/);
  assert.match(body, /Accident 10:15: Small graze/);
  assert.equal(toSmsAlphabet(body), body);
  assert.ok(smsParts(body) <= 2, `parts=${smsParts(body)}`);
});

test("parts are counted the way the networks charge", () => {
  assert.equal(smsParts("a".repeat(160)), 1);
  assert.equal(smsParts("a".repeat(161)), 2);
  assert.equal(smsParts("😀 hi"), 1);
  assert.equal(smsParts("😀" + "a".repeat(70)), 2);
});

test("the childminder's number survives even a very long summary", () => {
  const body = buildDailyText({
    childFirstName: "Ava", settingName: "Little Acorns",
    meals: Array.from({ length: 30 }, (_, i) => ({ meal: "LUNCH", food: `Food number ${i}`, amount: "all" })),
    sleeps: [], accidents: [], signedOutAt: "17:10", settingPhone: "07700 900456",
  });
  assert.ok(body.length <= 640);
  assert.ok(body.endsWith("Questions? Call us on 07700 900456. Please don't reply to this text."));
});

test("bottles and notes appear in the text", () => {
  const body = buildDailyText({
    childFirstName: "Leo", settingName: "Little Acorns", meals: [{ meal: "FRUIT_VEG", food: "Banana", amount: "all" }],
    sleeps: [], accidents: [], signedOutAt: "17:10", settingPhone: "07700 900456",
    bottles: [{ time: "10:00", ml: 150 }, { time: "14:30", ml: 120 }], notes: "  Loved the  sand tray!  ",
  });
  assert.match(body, /Bottles: 10:00 \(150ml\), 14:30 \(120ml\)/);
  assert.match(body, /Notes: Loved the sand tray!/);
  assert.ok(body.endsWith("Questions? Call us on 07700 900456. Please don't reply to this text."));
});
