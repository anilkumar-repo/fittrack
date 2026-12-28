import test from "node:test";
import assert from "node:assert/strict";
import { weekDay } from "./week-day.ts";

// 2026-12-28 is a Monday (1).
const today = "2026-12-30";
const show = (day: ReturnType<typeof weekDay>) => `${day.mark} ${day.activity} ${day.count}`;

test("This week: a strength plan shows done, missed, planned and rest days", () => {
  const profile = { trainingDays: [1, 3, 5] };
  assert.equal(show(weekDay(profile, "completed", false, "2026-12-28", today)), "done workout 1");
  assert.equal(show(weekDay(profile, "skipped", false, "2026-12-28", today)), "missed workout 0");
  assert.equal(show(weekDay(profile, undefined, false, today, today)), "planned workout 0");
  assert.equal(show(weekDay(profile, undefined, false, "2026-12-31", today)), "rest null 0");
  assert.equal(show(weekDay(profile, undefined, true, "2026-12-29", today)), "done yoga 1");
});

test("This week: workout and yoga on one day count as 2", () => {
  const day = weekDay({ trainingDays: [1] }, "completed", true, "2026-12-28", today);
  assert.equal(show(day), "done workout 2");
  assert.equal(day.description, "workout and yoga completed");
});

test("This week: planned yoga shows for both and yoga-only, and never for strength", () => {
  const friday = "2027-01-01";
  assert.equal(show(weekDay({ trainingDays: [1], trainingStyle: "both", yogaDays: [5] }, undefined, false, friday, today)), "planned yoga 0");
  assert.equal(show(weekDay({ trainingDays: [5], trainingStyle: "yoga", yogaDays: [5] }, undefined, false, friday, today)), "planned yoga 0");
  assert.equal(show(weekDay({ trainingDays: [1], trainingStyle: "strength", yogaDays: [5] }, undefined, false, friday, today)), "rest null 0");
});
