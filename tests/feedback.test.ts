import { test } from "node:test";
import assert from "node:assert/strict";
import { dueSchedule, parseAnswers, parseOptions, summarise, type Answers, type Question } from "../src/lib/feedback";

const qs: Question[] = [
  { id: "a", text: "Happy?", kind: "RATING", options: [], required: true },
  { id: "b", text: "Safe?", kind: "YES_NO", options: [], required: false },
  { id: "c", text: "Contact?", kind: "CHOICE", options: ["Text", "Email"], required: false },
  { id: "d", text: "Better?", kind: "LONG", options: [], required: false },
];
const form = (v: Record<string, string>) => (k: string) => v[k] ?? "";

test("answers are checked and kept", () => {
  const r = parseAnswers(qs, form({ overall: "5", q_a: "4", q_b: "Yes", q_c: "Email", q_d: " More outings ", name: " Pat " }));
  assert.deepEqual(r, { overall: 5, name: "Pat", answers: { a: 4, b: "Yes", c: "Email", d: "More outings" } });
});

test("missing or made-up answers are refused", () => {
  assert.match((parseAnswers(qs, form({ q_a: "4" })) as { error: string }).error, /star rating for the first/);
  assert.match((parseAnswers(qs, form({ overall: "4" })) as { error: string }).error, /question 2/);
  assert.match((parseAnswers(qs, form({ overall: "4", q_a: "9" })) as { error: string }).error, /1 to 5/);
  assert.match((parseAnswers(qs, form({ overall: "4", q_a: "3", q_c: "Pigeon" })) as { error: string }).error, /options/);
  assert.deepEqual((parseAnswers(qs, form({ overall: "3", q_a: "3" })) as { answers: object }).answers, { a: 3 });
});

test("summaries", () => {
  const rs: { answers: Answers; name: string }[] = [{ answers: { a: 5, b: "Yes", d: "Great" }, name: "" }, { answers: { a: 4, b: "No" }, name: "Pat" }, { answers: {}, name: "" }];
  assert.deepEqual(summarise(qs[0], rs), { kind: "RATING", count: 2, average: 4.5, spread: [0, 0, 0, 1, 1] });
  assert.deepEqual(summarise(qs[1], rs), { kind: "YES_NO", count: 2, tallies: [{ option: "Yes", count: 1 }, { option: "No", count: 1 }] });
  assert.deepEqual(summarise(qs[3], rs), { kind: "LONG", count: 1, texts: [{ text: "Great", name: "" }] });
});

test("schedules", () => {
  const terms = [{ name: "Spring 2027", start: "2027-01-04" }];
  assert.equal(dueSchedule("TERMLY", "", terms, "2027-01-31"), null);
  assert.equal(dueSchedule("TERMLY", "", terms, "2027-02-01"), "TERM:Spring 2027");
  assert.equal(dueSchedule("TERMLY", "", terms, "2027-03-01"), null);
  assert.equal(dueSchedule("YEARLY", "06-15", terms, "2027-06-20"), "YEAR:2027");
  assert.equal(dueSchedule("YEARLY", "12-30", terms, "2027-01-05"), "YEAR:2026");
  assert.equal(dueSchedule("YEARLY", "06-15", terms, "2027-07-20"), null);
  assert.equal(dueSchedule("MANUAL", "06-15", terms, "2027-06-15"), null);
});

test("options", () => assert.deepEqual(parseOptions("Text\nEmail, Text\n\n"), ["Text", "Email"]));
