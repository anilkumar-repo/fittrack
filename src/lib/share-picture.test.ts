import assert from "node:assert/strict";
import test from "node:test";
import { shareText } from "./share-picture.ts";
import type { WorkoutSession } from "./types";

const session = (title: string) => ({
  id: "a", date: "2026-12-25", status: "completed", plan: { title, exercises: [{ id: "bench", name: "Bench press" }, { id: "squat", name: "Squat" }] },
  exerciseLogs: [
    { exerciseId: "bench", status: "completed", sets: [{ completed: true, loadKg: 20 }, { completed: true, loadKg: 20 }] },
    { exerciseId: "squat", status: "partial", sets: [{ completed: true, loadKg: 32 }, { completed: false, loadKg: 90 }] },
  ],
}) as unknown as WorkoutSession;
const bests = [{ name: "Bench press", beforeKg: 17.5, nowKg: 20 }];
const base = { session: session("Foundation A · Full body"), bests, streak: 27, name: null, showWeights: false, unit: "kg" as const };

test("the share picture gives away no weight and no name unless switched on", () => {
  const text = shareText(base);
  assert.deepEqual(text, { title: "Full body, done!", badge: ["27", "in a row!"], lines: ["2 moves", "3 sets", "New best: Bench press"], name: null });
  assert.deepEqual(shareText({ ...base, bests: [] }).lines, ["2 moves", "3 sets"], "no record, no line");
});

test("weights show in the person's unit: the record, or else the heaviest finished set", () => {
  assert.equal(shareText({ ...base, showWeights: true }).lines[2], "New best: Bench press, 20 kg");
  assert.equal(shareText({ ...base, showWeights: true, unit: "lb" }).lines[2], "New best: Bench press, 44.1 lb");
  assert.equal(shareText({ ...base, showWeights: true, bests: [] }).lines[2], "Heaviest: Squat, 32 kg");
});

test("titles stay short, and a new or missing streak reads well", () => {
  assert.equal(shareText({ ...base, session: session("Push A · Chest, shoulders, triceps") }).title, "Push, done!");
  assert.equal(shareText({ ...base, session: session("My Monday plan") }).title, "My Monday plan, done!");
  assert.deepEqual(shareText({ ...base, streak: 1 }).badge, ["Streak", "started!"]);
  assert.deepEqual(shareText({ ...base, streak: 0 }).badge, ["Nice", "work!"]);
});
