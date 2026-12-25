import assert from "node:assert/strict";
import test from "node:test";
import type { ExercisePerformanceRecord } from "./progress.ts";
import { strengthAnswer } from "./strength.ts";

const record = (day: number, loadKg: number | null, reps = 10): ExercisePerformanceRecord => ({
  date: `2026-12-${String(day).padStart(2, "0")}`, sessionStatus: "completed", plannedSets: 1, plannedReps: 10, completedSets: 1, completedReps: reps,
  heaviestRecordedLoadKg: loadKg, sets: [{ actualReps: reps, loadKg, completed: true }],
} as ExercisePerformanceRecord);
const loads = (...values: Array<number | null>) => values.map((value, index) => record(index + 1, value));

test("getting stronger: heavier than at the start, and near the best", () => {
  const answer = strengthAnswer(loads(15, 18, 22, 31));
  assert.deepEqual([answer?.verdict, answer?.from, answer?.to, answer?.since], ["up", 15, 31, "2026-12-01"]);
});

test("holding steady: the same weight for the last four workouts, or well under the best", () => {
  const flat = strengthAnswer(loads(15, 18, 20, 20, 20, 20));
  assert.deepEqual([flat?.verdict, flat?.same, flat?.to], ["steady", 4, 20]);
  assert.equal(strengthAnswer(loads(10, 20, 14))?.verdict, "steady");
  assert.equal(strengthAnswer(loads(20, 20, 20))?.verdict, "steady");
});

test("the same weight for more reps is progress", () => {
  const answer = strengthAnswer([record(1, 20, 24), record(2, 20, 26), record(3, 20, 28), record(4, 20, 30)]);
  assert.deepEqual([answer?.verdict, answer?.measure, answer?.from, answer?.to, answer?.heldLoadKg], ["up", "amount", 24, 30, 20]);
});

test("lighter than at the start is said plainly", () => {
  assert.equal(strengthAnswer(loads(30, 28, 25))?.verdict, "down");
});

test("fewer than three workouts is too early, and nothing logged has no answer", () => {
  assert.equal(strengthAnswer(loads(10, 20))?.verdict, "early");
  assert.equal(strengthAnswer([]), null);
});

test("moves without a weight use the amount done", () => {
  const answer = strengthAnswer([record(1, null, 20), record(2, null, 24), record(3, null, 30)]);
  assert.deepEqual([answer?.verdict, answer?.measure], ["up", "amount"]);
});

test("a stalled lift never reads as getting stronger", () => {
  assert.equal(strengthAnswer(loads(15, 18, 22, 31), true)?.verdict, "steady");
});
