import assert from "node:assert/strict";
import test from "node:test";
import { deadliftInfo, deadliftNextLine, deadliftPace, deadliftProgress, deadliftStartWeight, deadliftStatus, withDeadliftAccess, withDeadliftScope } from "./deadlifts.ts";
import { createDemoState } from "./demo-data.ts";
import { isExerciseAllowedForProfile } from "./exercise-library.ts";
import { generateWorkout, plannedDeadliftIsPaused } from "./planner.ts";
import { getExerciseDefinition } from "./templates.ts";
import type { Profile, WorkoutPlan, WorkoutSession } from "./types";

const today = "2026-12-24";
const pro: Profile = {
  ...createDemoState().profile, experience: "pro", birthYear: 1990, goal: "muscle", deadliftConfirmedOn: "2026-12-01", trainingDays: [0, 1, 2, 3, 4, 5, 6], sessionsPerWeek: 7,
  trainingStartDate: "2026-12-01", levelSince: "2026-12-01", equipmentAvailability: "verified", availableEquipment: ["dumbbells", "bench", "barbell", "rack"],
};
const session = (date: string, ids: string[], extra: Partial<WorkoutSession> = {}): WorkoutSession => ({
  id: date, date, status: "completed", plan: { id: date, date, focus: "Legs A", exercises: ids.map((id) => getExerciseDefinition(id)!) } as unknown as WorkoutPlan,
  exerciseLogs: ids.map((exerciseId) => ({ exerciseId, plannedSets: 1, plannedReps: 8, status: "completed", sets: [{ completed: true, actualReps: 8, loadKg: 20 }] })) as unknown as WorkoutSession["exerciseLogs"], ...extra,
});

test("a trainer decides when there is one; otherwise your own confirmation opens deadlifts for adults", () => {
  assert.equal(withDeadliftAccess(pro, false, false, today).deadliftBy, "self");
  assert.equal(withDeadliftAccess(pro, false, true, today).deadliftEnabled, false, "a linked trainer who hasn't approved keeps them locked");
  assert.equal(withDeadliftAccess(pro, true, true, today).deadliftBy, "trainer");
  assert.equal(withDeadliftAccess({ ...pro, deadliftConfirmedOn: undefined }, false, false, today).deadliftEnabled, false);
  assert.equal(withDeadliftAccess({ ...pro, birthYear: 2010 }, false, false, today).deadliftEnabled, false);
});

test("only a signed-in Advanced or Pro adult without a trainer is offered the unlock", () => {
  const locked = { ...pro, deadliftConfirmedOn: undefined, deadliftEnabled: false };
  const options = { signedIn: true, trainerLinked: false, today };
  assert.equal(deadliftStatus(locked, [], options), "can_unlock");
  assert.equal(deadliftStatus({ ...locked, experience: "advanced" }, [], options), "can_unlock");
  assert.equal(deadliftStatus({ ...locked, experience: "beginner" }, [], options), "level");
  assert.equal(deadliftStatus({ ...locked, birthYear: 2010 }, [], options), "adults_only");
  assert.equal(deadliftStatus(locked, [], { ...options, trainerLinked: true }), "ask_trainer");
  assert.equal(deadliftStatus(locked, [], { ...options, signedIn: false }), "sign_in");
});

test("self-unlocked deadlifts start light, and pause after pain or a six-week break", () => {
  const open = withDeadliftAccess(pro, false, false, today);
  const pace = (sessions: WorkoutSession[], profile = open) => deadliftPace(profile, sessions, today);
  assert.equal(pace([]), "light");
  assert.equal(pace([session("2026-12-20", ["dumbbell_rdl"])]), "normal");
  assert.equal(pace([session("2026-12-20", ["dumbbell_rdl"], { review: { discomfort: true } as WorkoutSession["review"] })]), "paused");
  assert.equal(pace([session("2026-12-01", ["dumbbell_rdl"], { review: { discomfort: true } as WorkoutSession["review"] })]), "light", "light again once two pain-free weeks passed");
  assert.equal(pace([session("2026-11-01", ["dumbbell_rdl"])]), "paused");
  assert.equal(pace([session("2026-11-01", ["dumbbell_rdl"]), session("2026-12-22", ["hip_thrust"])]), "light");
  assert.equal(pace([], withDeadliftAccess(pro, true, false, today)), "normal", "a trainer's approval is not slowed down");
  assert.equal(pace([], { ...pro, deadliftEnabled: false }), "locked");
});

test("the plan puts the deadlift in light, and swaps it out again while paused", () => {
  const open = withDeadliftAccess(pro, false, false, today);
  // Find a day whose workout has the deadlift, walking the rotation forward.
  const sessions: WorkoutSession[] = [];
  let found: { date: string; plan: WorkoutPlan } | null = null;
  for (let day = 2; day <= 20 && !found; day++) {
    const date = `2026-12-${String(day).padStart(2, "0")}`;
    const plan = generateWorkout({ date, profile: open, sessions });
    if (plan?.exercises.some((exercise) => exercise.id === "dumbbell_rdl")) found = { date, plan };
    else if (plan) sessions.push({ ...session(date, []), plan });
  }
  assert.ok(found, "a Pro muscle plan includes the dumbbell RDL once unlocked");
  const rdl = found.plan.exercises.find((exercise) => exercise.id === "dumbbell_rdl")!;
  assert.deepEqual([rdl.sets, rdl.reps], [2, "8"]);
  assert.match(rdl.progressionAdvice ?? "", /flat/);
  const locked = generateWorkout({ date: found.date, profile: { ...pro, deadliftEnabled: false }, sessions })!;
  assert.ok(!locked.exercises.some((exercise) => exercise.id === "dumbbell_rdl"));
  const hurt = sessions.map((item, index) => index === sessions.length - 1 ? { ...item, review: { discomfort: true } as WorkoutSession["review"] } : item);
  const paused = generateWorkout({ date: found.date, profile: open, sessions: hurt })!;
  assert.ok(!paused.exercises.some((exercise) => exercise.id === "dumbbell_rdl"));
  assert.equal(plannedDeadliftIsPaused(found.plan, paused), true);
  assert.equal(plannedDeadliftIsPaused(found.plan, found.plan), false);
});

test("an Intermediate earns light deadlifts with six hip workouts and 14 days without pain", () => {
  const person: Profile = { ...pro, experience: "intermediate", deadliftConfirmedOn: undefined, deadliftEnabled: false };
  const options = { signedIn: true, trainerLinked: false, today };
  const day = (n: number) => `2026-12-${String(n).padStart(2, "0")}`;
  const hips = [1, 3, 5, 7, 9, 11].map((n) => session(day(n), ["hip_thrust"]));
  const pain = { review: { discomfort: true } as WorkoutSession["review"] };
  assert.equal(deadliftStatus(person, hips.slice(1), options), "earning");
  assert.equal(deadliftStatus(person, hips, options), "can_unlock");
  assert.equal(deadliftStatus(person, [...hips, session(day(15), ["goblet_squat"], pain)], options), "earning", "recent pain waits");
  assert.equal(deadliftStatus(person, [...hips, session(day(9), ["goblet_squat"], pain)], options), "can_unlock", "older pain doesn't");
  assert.equal(deadliftStatus({ ...person, birthYear: 2010 }, hips, options), "adults_only");
  assert.equal(deadliftStatus({ ...person, experience: "beginner" }, hips, options), "level");
  assert.equal(deadliftProgress([session(day(1), ["cable_glute_kickback"]), session(day(2), ["goblet_squat"]), session(day(3), ["hip_thrust"], { status: "in_progress" }), session(day(4), ["hip_thrust"], { sampleData: true })], today).hipWorkouts, 0);
});

test("the barbell deadlifts open after six pain-free light deadlift workouts", () => {
  const open = withDeadliftAccess({ ...pro, experience: "intermediate" }, false, false, today);
  const allowed = (sessions: WorkoutSession[], id: string, profile = open) => isExerciseAllowedForProfile(getExerciseDefinition(id)!, withDeadliftScope(profile, sessions, today));
  const done = [1, 3, 5, 7, 9, 11].map((n) => session(`2026-12-${String(n).padStart(2, "0")}`, ["dumbbell_rdl"]));
  for (const id of ["dumbbell_rdl", "db_deadlift", "kettlebell_deadlift"]) assert.ok(allowed([], id), id);
  for (const id of ["barbell_rdl", "conventional_deadlift", "sumo_deadlift", "good_morning", "single_leg_rdl"]) {
    assert.ok(!allowed(done.slice(1), id), id);
    assert.ok(allowed(done, id), id);
  }
  const hurt = done.map((item, index) => index ? item : { ...item, review: { discomfort: true } as WorkoutSession["review"] });
  assert.ok(!allowed(hurt, "barbell_rdl"), "a workout with pain doesn't count");
  assert.ok(allowed([], "barbell_rdl", withDeadliftAccess(pro, false, false, today)), "Pro has them all");
  assert.ok(allowed([], "barbell_rdl", withDeadliftAccess({ ...pro, experience: "intermediate" }, true, true, today)), "a trainer's approval covers them all");
});

test("first weights are low, and in the person's own unit", () => {
  const person: Profile = { ...pro, experience: "intermediate" };
  const start = (id: string, unit: "kg" | "lb" = "kg", profile = person) => deadliftStartWeight(getExerciseDefinition(id)!, profile, unit);
  assert.match(start("dumbbell_rdl"), /5–8 kg in each hand/);
  assert.match(start("kettlebell_deadlift"), /one kettlebell of 8–12 kg/);
  assert.match(start("conventional_deadlift", "lb"), /empty bar \(45 lb\)/);
  assert.match(start("single_leg_rdl"), /without a weight/);
  assert.match(start("dumbbell_rdl", "kg", pro), /lift 15 times/);
});

test("a locked deadlift says what is left, with the person's own counts", () => {
  const beginner: Profile = { ...pro, experience: "beginner", deadliftConfirmedOn: undefined, deadliftEnabled: false, sessionsPerWeek: 3 };
  const options = { signedIn: true, trainerLinked: false, today };
  const hips = [2, 4, 6, 8].map((n) => session(`2026-12-0${n}`, ["glute_bridge"]));
  const info = deadliftInfo(beginner, hips, options);
  assert.equal(info.status, "level");
  assert.deepEqual(info.steps.map((item) => [item.label, item.done, item.needed]), [
    ["Hip workouts", 4, 6], ["Weeks at Beginner", 3, 8], ["Workouts finished", 4, 20], ["Workouts in the last 4 weeks", 4, 9], ["Pain-free for 2 weeks", 1, 1],
  ]);
  assert.match(deadliftNextLine(info), /Still to go: Hip workouts: 4 of 6, Weeks at Beginner: 3 of 8/);
  assert.doesNotMatch(deadliftNextLine(info), /Pain-free/, "what is done isn't repeated");
  assert.ok(deadliftInfo({ ...beginner, birthYear: 2010 }, hips, options).steps.some((item) => item.label === "18 or older" && !item.met));
  assert.deepEqual(deadliftInfo(beginner, hips, { ...options, trainerLinked: true }).steps, [], "a trainer decides, so there is nothing to count");
  assert.match(deadliftNextLine(deadliftInfo({ ...beginner, experience: "intermediate" }, hips, options)), /Hip workouts: 4 of 6\./);
  assert.match(deadliftNextLine(deadliftInfo({ ...beginner, experience: "pro" }, [], options)), /Settings, under Safety rules/);
  const light = withDeadliftScope(withDeadliftAccess({ ...pro, experience: "intermediate" }, false, false, today), [], today);
  assert.match(deadliftNextLine(deadliftInfo(light, [session("2026-12-20", ["db_deadlift"])], options)), /Pain-free deadlift workouts: 1 of 6/);
});
