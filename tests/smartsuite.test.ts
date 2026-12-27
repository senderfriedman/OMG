import { test } from "node:test";
import assert from "node:assert/strict";
import { mapChild, releaseFor, text, day, phone } from "../src/lib/smartsuite-map";

const child = {
  id: "cr1", title: "Ava Rose Patel",
  sbae38143f: "Avi", sffbe39053: { date: "2023-05-04T00:00:00Z", include_time: false }, s2dc5df5e1: "1 High St, London",
  sf68e0b246: ["set1"], s5d411542a: ["po1"],
  s1c50eb81c: "Priya Patel", s76fcfc7cd: [{ phone_country: "GB", phone_number: "07700900123", sys_title: "+44 7700 900123" }], s2ffcb7ef6: ["priya@example.com"],
  sd3efe7a5e: "Raj Patel", sbd7f103c1: [{ phone_number: "07700900124" }], s95ee924ae: [],
  s5877a664d: "FTrUQ",
  sfccdfde91: "Nana Patel", se25f43c8e: "Grandmother", secaaba16f: [{ sys_title: "+44 7700 900125" }],
  s24c5a6843: "Dr Smith", sd7d64bf06: "High St Surgery", sb026c7590: [{ sys_title: "020 7946 0000" }],
  s220ab1bb4: "XQgro", sf63b5cc07: "Peanuts", s23389b137: "G6CNc", s498ec1745: "DOhs8", s66215d257: "Inhaler as needed",
  s974fa54e9: "Mum, Dad or Nana", s840598bbd: ["fr1"], s3e62c11b2: { date: "2026-11-20T00:00:00Z" },
};
const onboarding = { id: "po1", sf269772b3: "Ava", s81309d156: "Patel", s4cf4c039b: "Y4GpB", s0e491599d: "Dinosaurs", s99b59a9f6: "j71X2" };

test("value helpers read SmartSuite shapes", () => {
  assert.equal(text(["a@b.com"]), "a@b.com");
  assert.equal(day({ date: "2027-01-04T00:00:00Z" }), "2027-01-04");
  assert.equal(phone([{ phone_number: "0770", sys_title: "+44 770" }]), "+44 770");
  assert.equal(text({ value: "OTHER_VALUE", other: "x" }), "OTHER_VALUE");
});

test("a Children Record maps to the app's child and contacts", () => {
  const m = mapChild(child, onboarding);
  assert.equal(m.firstName, "Ava"); assert.equal(m.lastName, "Patel"); assert.equal(m.knownAs, "Avi");
  assert.equal(m.dateOfBirth, "2023-05-04"); assert.equal(m.livesWith, "Both parents");
  assert.equal(m.allergies, "Peanuts"); assert.equal(m.healthNotes, "Medication: Inhaler as needed");
  assert.equal(m.gpName, "Dr Smith"); assert.equal(m.gpPhone, "020 7946 0000");
  assert.match(m.aboutChild, /Interests: Dinosaurs\nHome language: Yiddish/);
  assert.equal(m.collectionNote, "Mum, Dad or Nana");
  const [mother, father, nana] = m.contacts;
  assert.deepEqual([mother.key, mother.phone, mother.email, mother.hasParentalResponsibility, mother.address], ["mother", "+44 7700 900123", "priya@example.com", true, "1 High St, London"]);
  assert.deepEqual([father.key, father.hasParentalResponsibility], ["father", false]);
  assert.deepEqual([nana.key, nana.relationship, nana.isEmergencyContact], ["ec1", "Grandmother", true]);
  assert.equal(m.contacts.length, 3);
});

test("without onboarding the name is split from the title and nothing is assumed", () => {
  const m = mapChild({ ...child, s220ab1bb4: "D8T53" }, null);
  assert.equal(m.firstName, "Ava"); assert.equal(m.lastName, "Rose Patel"); assert.equal(m.allergies, "");
  assert.equal(m.contacts[0].hasParentalResponsibility, false);
});

const terms = [{ name: "Autumn 2026", start: "2026-09-03" }, { name: "Spring 2027", start: "2027-01-04" }, { name: "Summer 2027", start: "2027-04-19" }];

test("release: 3 days before the funded term", () => {
  const funding = new Map([["fr1", { id: "fr1", s84c84c4e7: "FDPU9" }]]);
  assert.deepEqual(releaseFor(child, funding, terms, "2027-04-15"), { term: "Summer 2027", releaseOn: "2027-04-16", due: false });
  assert.equal(releaseFor(child, funding, terms, "2027-04-16").due, true);
});

test("release: without funding, the first term after approval", () => {
  const r = releaseFor({ ...child, s840598bbd: [] }, new Map(), terms, "2026-12-27");
  assert.deepEqual(r, { term: "Spring 2027", releaseOn: "2027-01-01", due: false });
  assert.equal(releaseFor({ ...child, s840598bbd: [] }, new Map(), terms, "2027-01-01").due, true);
});

test("release: no term dates means wait", () => {
  assert.deepEqual(releaseFor({ ...child, s840598bbd: [] }, new Map(), [], "2027-01-01"), { term: null, releaseOn: null, due: false });
});
