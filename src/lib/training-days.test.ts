import assert from "node:assert/strict";
import test from "node:test";
import { weeklyReview } from "./coach-review.ts";
import { shiftDate, weekdayOf } from "./dates.ts";
import { unexplainedMissedDays } from "./missed-days.ts";
import { generateWorkout } from "./planner.ts";
import { buildProgressTimeline, calculateConsistency } from "./progress.ts";
import { weeklyReport } from "./recovery.ts";
import { buildStreakTimeline } from "./streak.ts";
import { accountPastDays, clearAccountDays, isTrainingDay, rememberDays, saveAccountDays, trainingDaysOn, withPastDays } from "./training-days.ts";
import type { Profile, WorkoutPlan, WorkoutSession } from "./types";
import { weekDay } from "./week-day.ts";

// Monday 28 December 2026. Monday, Wednesday and Friday for four weeks, every workout done.
const today = "2026-12-28";
const profile: Profile = {
  id: "guest", displayName: "Asha", experience: "beginner", sessionsPerWeek: 3, trainingDays: [1, 3, 5], trainingStartDate: "2026-11-30", timeZone: "Asia/Kolkata",
  deadliftEnabled: false, trainerRole: false, preferredSessionMinutes: 40, equipmentAvailability: "unknown", availableEquipment: [],
};
const plan = generateWorkout({ date: "2026-12-02", profile, sessions: [] }) as WorkoutPlan;
const sessions: WorkoutSession[] = [];
for (let date = profile.trainingStartDate; date < today; date = shiftDate(date, 1)) {
  if (profile.trainingDays.includes(weekdayOf(date))) sessions.push({ id: date, date, status: "completed", plan, exerciseLogs: [] });
}

test("a day added today never makes past days count as missed", () => {
  const changed = withPastDays(profile, { ...profile, trainingDays: [1, 2, 3, 5], sessionsPerWeek: 4 }, today);
  assert.equal(calculateConsistency(changed, sessions, today)?.percent, calculateConsistency(profile, sessions, today)?.percent);
  assert.deepEqual(unexplainedMissedDays(changed, sessions, today), []);
  assert.equal(buildStreakTimeline(changed, sessions, today).current, sessions.length);
  assert.equal(weeklyReview({ profile: changed, sessions, today }).planned, weeklyReview({ profile, sessions, today }).planned);
  assert.equal(weekDay(changed, undefined, false, "2026-12-22", today).mark, "rest");
  assert.equal(weekDay(changed, undefined, false, "2026-12-29", today).mark, "planned");
  assert.equal(buildProgressTimeline(changed, sessions, today).find((day) => day.date === "2026-12-22")?.status, "rest_day");
  // Without the memory, the same change does invent missed days.
  assert.deepEqual(unexplainedMissedDays({ ...changed, pastTrainingDays: undefined }, sessions, today), ["2026-12-22"]);
});

test("a day removed today still counts for the weeks it was planned, and its missed day can be answered", () => {
  const missedWednesday = sessions.filter((session) => session.date !== "2026-12-23");
  const changed = withPastDays(profile, { ...profile, trainingDays: [1, 5], sessionsPerWeek: 2 }, today);
  assert.deepEqual(unexplainedMissedDays(changed, missedWednesday, today), ["2026-12-23"]);
  assert.ok(generateWorkout({ date: "2026-12-23", profile: changed, sessions: missedWednesday }), "the question needs that day's plan to be saved");
  assert.equal(generateWorkout({ date: "2026-12-30", profile: changed, sessions: missedWednesday }), null);
  assert.equal(weeklyReport(changed, missedWednesday, "2026-12-21", today).planned, 3);
});

test("new days count from the day of the change, and several changes in one day are one", () => {
  const first = withPastDays(profile, { ...profile, trainingDays: [2, 4] }, today);
  assert.deepEqual(trainingDaysOn(first, shiftDate(today, -1)), [1, 3, 5]);
  assert.deepEqual(trainingDaysOn(first, today), [2, 4]);
  assert.equal(isTrainingDay(first, today), false);
  assert.deepEqual(withPastDays(first, { ...first, trainingDays: [0, 6] }, today).pastTrainingDays, first.pastTrainingDays);
  assert.deepEqual(withPastDays(first, { ...first, trainingDays: [5, 3, 1] }, today).pastTrainingDays, [], "changed back the same day");
  const later = withPastDays(first, { ...first, trainingDays: [6] }, "2027-01-10");
  assert.deepEqual([trainingDaysOn(later, "2026-12-20"), trainingDaysOn(later, "2027-01-09"), trainingDaysOn(later, "2027-01-10")], [[1, 3, 5], [2, 4], [6]]);
  assert.equal(withPastDays(profile, { ...profile, trainingDays: [5, 1, 3] }, today).pastTrainingDays, undefined, "only the order changed");
  assert.deepEqual(rememberDays(undefined, [1], [1], today), []);
});

test("an account's old days are kept on this phone, per person", () => {
  const store = new Map<string, string>();
  const original = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", { configurable: true, value: { localStorage: { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => void store.set(key, value), removeItem: (key: string) => void store.delete(key) } } });
  try {
    const guest = withPastDays(profile, { ...profile, trainingDays: [2, 4] }, today);
    const account: Profile = { ...profile, id: "account", trainingDays: [2, 4] };
    assert.deepEqual(accountPastDays(account, today, guest), guest.pastTrainingDays, "a guest's past moves into the new account");
    assert.deepEqual(accountPastDays({ ...account, trainingDays: [6] }, today, guest), [], "but not into another plan");
    saveAccountDays({ ...account, pastTrainingDays: guest.pastTrainingDays });
    assert.deepEqual(accountPastDays({ ...account, trainingDays: [6] }, "2027-01-10"), [...guest.pastTrainingDays!, { until: "2027-01-10", days: [2, 4] }], "changed by a trainer or on another phone");
    assert.deepEqual(accountPastDays({ ...account, id: "someone-else" }, today), []);
    clearAccountDays();
    assert.deepEqual(accountPastDays(account, today), []);
    store.set("rozfit-training-days", "{broken");
    assert.deepEqual(accountPastDays(account, today), []);
  } finally {
    if (original) Object.defineProperty(globalThis, "window", original); else delete (globalThis as { window?: unknown }).window;
  }
});

test("yoga-only people: finished yoga days are their week", () => {
  const yoga: Profile = { ...profile, trainingStyle: "yoga", yogaDays: [1, 3, 5] };
  const done = ["2026-12-21", "2026-12-23", "2026-12-24"];
  const report = weeklyReport(yoga, [], "2026-12-21", "2026-12-27", done);
  assert.deepEqual([report.completed, report.planned, report.consistency], [3, 3, 100]);
  assert.match(report.rozi, /Every planned yoga day done/);
  assert.equal(report.minutes, null, "no workout was timed, so no \"0 minutes\"");
  assert.match(weeklyReport(yoga, [], "2026-12-21", "2026-12-22", ["2026-12-21"]).rozi, /^1 yoga day done/);
  assert.equal(calculateConsistency(yoga, [], "2026-12-27", 7, done)?.completedScheduledDays, 2, "the extra Thursday is not a planned day");
  assert.equal(buildProgressTimeline(yoga, [{ id: "p", date: "2026-12-23", status: "planned", plan, exerciseLogs: [] }], "2026-12-27", 7, done).filter((day) => day.status === "completed" && !day.session).length, 3);
  // Everyone else keeps counting workouts only.
  for (const style of ["strength", "both", undefined] as const) {
    assert.equal(weeklyReport({ ...yoga, trainingStyle: style }, [], "2026-12-21", "2026-12-27", done).completed, 0);
    assert.equal(calculateConsistency({ ...yoga, trainingStyle: style }, [], "2026-12-27", 7, done)?.completedScheduledDays, 0);
  }
});
