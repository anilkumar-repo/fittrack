import assert from "node:assert/strict";
import test from "node:test";
import { workoutMoment } from "./moments.ts";
import type { WorkoutSession } from "./types";

const done = (date: string, extra: Partial<WorkoutSession> = {}, sets = 1) => ({
  id: date, date, status: "completed", plan: {}, exerciseLogs: [{ sets: Array.from({ length: sets }, () => ({ completed: true })) }], ...extra,
}) as unknown as WorkoutSession;
const today = "2026-12-25";
const base = { today, now: Date.parse(`${today}T18:00:00Z`), lastRecordShown: null };
const bests = [{ name: "Bench press", beforeKg: 17.5, nowKg: 20 }, { name: "Squat", beforeKg: 30, nowKg: 32 }];

test("the first finished workout beats a record; sample and skipped days don't count as earlier workouts", () => {
  const session = done(today);
  assert.deepEqual(workoutMoment({ ...base, session, sessions: [session], bests }), { kind: "first" });
  const others = [done("2026-12-20", { sampleData: true }), done("2026-12-21", { status: "skipped" }), session];
  assert.equal(workoutMoment({ ...base, session, sessions: others, bests: [] })?.kind, "first");
  assert.equal(workoutMoment({ ...base, session: done(today, {}, 0), sessions: [], bests: [] }), null, "nothing logged, nothing to celebrate");
});

test("a record takes the full screen at most once in seven days", () => {
  const session = done(today);
  const sessions = [done("2026-12-20"), session];
  assert.deepEqual(workoutMoment({ ...base, session, sessions, bests }), { kind: "record", best: bests[0], others: ["Squat"] });
  assert.equal(workoutMoment({ ...base, session, sessions, bests: [] }), null);
  assert.equal(workoutMoment({ ...base, session, sessions, bests, lastRecordShown: "2026-12-19" }), null, "six days ago");
  assert.equal(workoutMoment({ ...base, session, sessions, bests, lastRecordShown: "2026-12-18" })?.kind, "record", "a week ago");
});

test("old workouts opened on a new phone stay quiet; one logged late just now does not", () => {
  const old = done("2026-12-22", { completedAt: "2026-12-22T18:00:00Z" });
  assert.equal(workoutMoment({ ...base, session: old, sessions: [old], bests }), null);
  const late = done("2026-12-22", { completedAt: `${today}T17:59:00Z` });
  assert.equal(workoutMoment({ ...base, session: late, sessions: [late], bests })?.kind, "first");
});
