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
    meals: [{ meal: "DINNER", food: "Pasta bake – veggie", amount: "most" }, { meal: "SNACK", food: "Fruit", amount: "all" }],
    sleeps: [{ start: "12:40", end: "13:55", minutes: 75 }],
    accidents: [{ time: "10:15", injury: "Small graze on left knee", firstAid: "Cleaned, plaster" }],
    signedOutAt: "17:10 by Priya Patel",
    settingPhone: "07700 900456",
  });
  assert.ok(body.endsWith("\n\nCall us on 07700 900456. Please don't reply to this text."));
  assert.match(body, /\nMEALS\nDinner: Pasta bake - veggie \(most\)\nSnack: Fruit \(all\)\n/);
  assert.match(body, /\nSLEEP\n12:40-13:55 \(1h 15m\)\n/);
  assert.match(body, /\nACCIDENT\n10:15 Small graze on left knee\. First aid: Cleaned, plaster\.\nPlease sign the accident record\./);
  assert.match(body, /\nCollected 17:10 by Priya Patel\n/);
  assert.equal(toSmsAlphabet(body), body);
  assert.ok(smsParts(body) <= 3, `parts=${smsParts(body)}`);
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
    meals: Array.from({ length: 30 }, (_, i) => ({ meal: "DINNER", food: `Food number ${i}`, amount: "all" })),
    sleeps: [], accidents: [], signedOutAt: "17:10", settingPhone: "07700 900456",
  });
  assert.ok(body.length <= 640);
  assert.ok(body.endsWith("\n\nCall us on 07700 900456. Please don't reply to this text."));
});

test("bottles and notes appear in the text", () => {
  const body = buildDailyText({
    childFirstName: "Leo", settingName: "Little Acorns", meals: [{ meal: "FRUIT_VEG", food: "Banana", amount: "all" }],
    sleeps: [], accidents: [], signedOutAt: "17:10", settingPhone: "07700 900456",
    bottles: [{ time: "10:00", ml: 150 }, { time: "14:30", ml: 120 }], notes: "  Loved the  sand tray!  ",
  });
  assert.match(body, /\nBOTTLES\n10:00 - 150ml\n14:30 - 120ml\nTotal: 270ml\n/);
  assert.match(body, /\nNOTES\nLoved the sand tray!\n/);
  assert.match(body, /\nFruit & veg: Banana \(all\)\n/);
  assert.ok(body.endsWith("\n\nCall us on 07700 900456. Please don't reply to this text."));
});

test("meals follow the order of the day and empty sections are left out", () => {
  const body = buildDailyText({
    childFirstName: "Mia", settingName: "Little Acorns", dayLabel: "Sun 27 Dec",
    meals: [{ meal: "SNACK", food: "Soup", amount: "some" }, { meal: "BREAKFAST", food: "Toast", amount: "all" }, { meal: "DINNER", food: "Pasta", amount: "most" }, { meal: "DINNER", food: "Peas", amount: "none" }],
    sleeps: [], accidents: [], signedOutAt: "17:10",
  });
  assert.ok(body.startsWith("Mia's day at Little Acorns - Sun 27 Dec\n\nMEALS\nBreakfast: Toast (all)\nDinner: Pasta (most), Peas (none)\nSnack: Soup (some)\n"));
  assert.match(body, /\nSLEEP\nNo nap today\n/);
  assert.ok(!/BOTTLES|ACCIDENT|NOTES/.test(body));
});

test("medicine given today is listed under its own heading", () => {
  const body = buildDailyText({
    childFirstName: "Mia", settingName: "Little Acorns", meals: [], sleeps: [], accidents: [], signedOutAt: "17:10",
    medicines: [{ time: "12:30", name: "Calpol", dose: "5ml" }],
  });
  assert.match(body, /\nSLEEP\nNo nap today\n\nMEDICINE\n12:30 Calpol - 5ml\n/);
});
