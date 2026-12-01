import assert from "node:assert/strict";
import test from "node:test";
import { buildDataExport, isCompleteInviteCode, normalizeInviteCode } from "./account-data.ts";
import { createDemoState } from "./demo-data.ts";
import { generateWorkout } from "./planner.ts";

test("tidies typed trainer codes and accepts only complete ones", () => {
  assert.equal(normalizeInviteCode(" abcd-efgh "), "ABCDEFGH");
  assert.equal(normalizeInviteCode("abcd efgh jk"), "ABCDEFGH");
  assert.equal(isCompleteInviteCode("ABCDEFGH"), true);
  assert.equal(isCompleteInviteCode("ABCDEFG"), false);
  assert.equal(isCompleteInviteCode("ABCDEF01"), false);
});

test("exports the person's own records without account identifiers or sample data", () => {
  const state = createDemoState();
  const plan = generateWorkout({ date: "2026-11-10", profile: { ...state.profile, trainingDays: [2, 4, 6] }, sessions: [] });
  assert.ok(plan);
  const exported = buildDataExport({
    ...state,
    sessions: [
      { id: "a", date: "2026-11-10", status: "planned", plan, exerciseLogs: [] },
      { id: "b", date: "2026-11-03", status: "completed", plan, exerciseLogs: [], sampleData: true },
    ],
    bodyWeightEntries: [{ id: "w", measuredOn: "2026-11-10", weightKg: 61.5 }],
  }, "2026-11-12T00:00:00.000Z");
  assert.equal(exported.workouts.length, 1);
  assert.equal(exported.workouts[0].date, "2026-11-10");
  assert.deepEqual(exported.bodyWeight, [{ measuredOn: "2026-11-10", weightKg: 61.5 }]);
  assert.equal("id" in exported.profile, false);
  assert.equal(exported.storedIn, "this device only");
});

test("the export includes yoga: finished flows, flexibility check-ins and flows saved on the phone", () => {
  const state = createDemoState();
  const exported = buildDataExport(state, "2026-12-01T00:00:00.000Z", {
    flows: [{ date: "2026-11-30", flowId: "calm-before-bed", minutes: 10 }, { date: "2026-11-20", flowId: "challenge-1", minutes: 5 }],
    flexibility: [{ date: "2026-11-30", reach: 3 }],
    savedFlows: [{ title: "Hips flow", steps: "low-lunge.l.30,low-lunge.r.30", savedAt: "2026-11-30T10:00:00.000Z" }],
  });
  assert.deepEqual(exported.yoga.finishedFlows.map((item) => item.date), ["2026-11-20", "2026-11-30"], "oldest first");
  assert.deepEqual(exported.yoga.flexibilityCheckIns, [{ date: "2026-11-30", reach: 3 }]);
  assert.equal(exported.yoga.savedFlowsOnThisPhone[0].title, "Hips flow");
  assert.deepEqual(buildDataExport(state, "2026-12-01T00:00:00.000Z").yoga, { finishedFlows: [], flexibilityCheckIns: [], savedFlowsOnThisPhone: [] });
});
