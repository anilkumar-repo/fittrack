import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { applyCare, atLeastReps, fitsCare } from "./care-plan.ts";
import { askNormalPlan, careFromSnapshot, careOf, careSnapshot, clearCare, healthChange, LYING_MOVES, MINOR_MIN_REPS, saveCare, type CareAnswers } from "./care.ts";
import { createDemoState } from "./demo-data.ts";
import { workoutPlanMatchesProfile } from "./exercise-library.ts";
import { canUseExercise, swapChoices } from "./exercise-swap.ts";
import { generateWorkout, preserveManualExerciseChoices } from "./planner.ts";
import { planWorkout } from "./rozi-plan.ts";
import { EXERCISE_LIBRARY, getExerciseDefinition } from "./templates.ts";
import { everLoaded, isBodyweight, trackingOf } from "./tracking.ts";
import { DEFAULT_TRAINER_RULE_SETTINGS } from "./trainer-rules.ts";
import type { EquipmentKey, Profile, WorkoutPlan, WorkoutSession } from "./types.ts";
import { normalizeWorkoutSession } from "./workout-tracking.ts";

const TODAY = "2026-12-28";
const GYM: EquipmentKey[] = ["dumbbells", "bench", "cable_machine", "leg_press", "leg_curl_machine", "rack", "mat", "chair", "barbell", "smith_machine", "gym_machines", "pullup_bar", "step", "back_extension", "cardio_machine"];
const PLACES: EquipmentKey[][] = [[], ["dumbbells"], ["dumbbells", "bench", "resistance_band"], GYM];

function person(patch: Partial<Profile> = {}, care: CareAnswers = {}): Profile {
  return { ...createDemoState().profile, birthYear: undefined, birthDate: "1990-05-01", trainingDays: [0, 1, 2, 3, 4, 5, 6], trainingStartDate: TODAY, experience: "beginner", equipmentAvailability: "verified", availableEquipment: [], ...patch, care };
}
const born = (age: number) => ({ birthDate: `${2026 - age}-01-10` });

/** Every goal, level, place and stage of the year, for one kind of person. */
function* everyPlan(patch: Partial<Profile>, care: CareAnswers, levels: Array<Profile["experience"]> = ["beginner", "intermediate", "advanced", "pro"]): Generator<{ plan: WorkoutPlan; profile: Profile; what: string }> {
  for (const goal of ["muscle", "tone", "fatloss", undefined] as const) for (const experience of levels) for (const availableEquipment of PLACES) for (const weeks of [0, 3, 9, 20, 36]) for (let day = 0; day < 7; day++) {
    const start = new Date(Date.parse(`${TODAY}T12:00:00Z`) - weeks * 7 * 86_400_000).toISOString().slice(0, 10);
    const date = new Date(Date.parse(`${TODAY}T12:00:00Z`) + day * 86_400_000).toISOString().slice(0, 10);
    const profile = person({ goal, experience, availableEquipment, trainingStartDate: start, planAdjustments: { setDelta: 1, swaps: {} } as never, ...patch }, care);
    const sessions: WorkoutSession[] = [];
    // The rotation moves on with the days before.
    for (let before = 0; before < day; before++) {
      const past = new Date(Date.parse(`${TODAY}T12:00:00Z`) + before * 86_400_000).toISOString().slice(0, 10);
      const plan = generateWorkout({ date: past, profile: { ...profile, care: {} }, sessions });
      if (plan) sessions.push({ id: past, date: past, status: "in_progress", plan, exerciseLogs: [] });
    }
    const plan = generateWorkout({ date, profile, sessions: sessions.slice(-2) });
    assert.ok(plan);
    yield { plan, profile, what: `${goal} ${experience} ${availableEquipment.length} week ${weeks} day ${day}: ${plan.exercises.map((item) => item.id).join(",")}` };
  }
}

function checkSaved(plan: WorkoutPlan, profile: Profile, what: string) {
  const saved = normalizeWorkoutSession(JSON.parse(JSON.stringify({ id: "x", date: plan.date, status: "planned", plan, exerciseLogs: [] })))!;
  assert.ok(workoutPlanMatchesProfile(saved.plan, profile), `planned again for ever: ${what}`);
  assert.doesNotMatch(JSON.stringify(saved), /pregnan|condition(?!ing|al)|doctor|midwife/i, what);
  assert.ok(plan.exercises.length >= 3, `too few moves: ${what}`);
  assert.equal(new Set(plan.exercises.map((item) => item.id)).size, plan.exercises.length, `the same move twice: ${what}`);
}

test("who gets which plan", () => {
  const mode = (patch: Partial<Profile>, care: CareAnswers = {}) => careOf(person(patch, care), TODAY).mode;
  assert.equal(mode(born(70)), "gentle");
  assert.equal(mode({ ...born(70), experience: "intermediate" }), "normal", "a fit older person keeps the normal plan");
  assert.equal(mode({ ...born(70), experience: "intermediate" }, { gentle: true }), "gentle", "and can switch it on");
  assert.equal(mode({ ...born(70), experience: "intermediate" }, { gentleSince: "2026-12-01" }), "gentle", "a level that went up by itself does not end it");
  assert.equal(mode(born(70), { gentle: false }), "normal");
  assert.equal(mode(born(64)), "normal");
  assert.equal(mode({ birthDate: undefined }), "normal", "unknown age: the normal plan");
  assert.equal(mode({}, { condition: true }), "gentle", "until the doctor question is answered");
  assert.equal(mode({}, { condition: true, doctorOk: true, gentle: false }), "gentle", "a health switch wins");
  assert.equal(mode({}, { pregnant: true, doctorOk: false }), "wait");
  assert.equal(mode({}, { doctorOk: false }), "normal", "an old answer without a switch means nothing");
  assert.equal(careOf(person(born(17)), TODAY).minor, true);
  assert.equal(careOf(person(born(18)), TODAY).minor, false);
  assert.equal(careOf(person({ birthDate: undefined }), TODAY).minor, false);
});

test("after 4 weeks the app asks about the normal plan, but never with a health switch on", () => {
  const ask = (care: CareAnswers, patch: Partial<Profile> = born(70)) => askNormalPlan(person(patch, care), TODAY);
  assert.equal(ask({ gentleSince: "2026-11-30" }), true);
  assert.equal(ask({ gentleSince: "2026-12-01" }), false);
  assert.equal(ask({}), false);
  assert.equal(ask({ gentleSince: "2026-11-30", condition: true, doctorOk: true }), false);
  assert.equal(ask({ gentleSince: "2026-11-30", gentle: true }), false);
  assert.equal(ask({ gentleSince: "2026-11-30", gentle: false }), false);
});

test("the doctor is asked again for something new, and forgotten with the last switch", () => {
  const change = (now: CareAnswers, patch: CareAnswers) => ({ ...now, ...healthChange(now, patch) });
  assert.equal(change({ condition: true, doctorOk: true }, { pregnant: true }).doctorOk, undefined);
  assert.equal(change({ condition: true, pregnant: true, doctorOk: false }, { pregnant: false }).doctorOk, false);
  assert.equal(change({ condition: true, doctorOk: true }, { condition: false }).doctorOk, undefined);
});

test("every move done lying on the back or tummy is on the pregnancy list", () => {
  // On the side, half sitting on a raised bench, or only "palms face down".
  const upright = new Set(["relaxed_breathing", "incline_db_press", "barbell_incline_bench", "side_plank", "inverted_row", "reverse_curl", "reverse_wrist_curl", "underhand_barbell_row", "reverse_db_fly"]);
  for (const exercise of EXERCISE_LIBRARY) {
    if (/\b(lie|lying|on your back|face[- ]?down|face up|prone|chest[- ]down)\b/i.test([exercise.name, ...exercise.instructions, ...exercise.cues].join(" "))) assert.ok(LYING_MOVES.has(exercise.id) || upright.has(exercise.id), exercise.id);
  }
  for (const id of LYING_MOVES) assert.ok(getExerciseDefinition(id), id);
});

test("gentle plan: at most 2 sets and longer rests, for every goal, level and place", () => {
  for (const care of [{ gentle: true }, { condition: true, doctorOk: true }]) for (const { plan, profile, what } of everyPlan({}, care)) {
    checkSaved(plan, profile, what);
    for (const exercise of plan.exercises) {
      assert.ok(fitsCare(exercise, careOf(profile, plan.date)), what);
      if (exercise.category !== "conditioning") assert.ok(exercise.sets <= 2 && exercise.restSeconds >= 90, `${exercise.id} ${exercise.sets} sets, ${exercise.restSeconds} s: ${what}`);
      assert.doesNotMatch(`${exercise.progressionAdvice} ${exercise.loadGuidance}`, /load step|increment/, what);
    }
  }
});

test("a 70-year-old beginner without equipment sits and stands and pushes the wall", () => {
  const plan = generateWorkout({ date: TODAY, profile: person({ ...born(70), goal: "fatloss" }), sessions: [] })!;
  const ids = plan.exercises.map((exercise) => exercise.id);
  assert.ok(ids.includes("sit_to_stand") && ids.includes("wall_pushup"), ids.join());
  assert.ok(!ids.some((id) => ["bodyweight_squat", "pushup", "reverse_lunge", "floor_plank"].includes(id)), ids.join());
});

test("pregnancy: nothing lying down in any plan, and a swap can't bring it back", () => {
  const care = { pregnant: true, doctorOk: true };
  for (const { plan, profile, what } of everyPlan({}, care)) {
    checkSaved(plan, profile, what);
    assert.ok(!plan.exercises.some((exercise) => LYING_MOVES.has(exercise.id)), what);
  }
  const profile = person({ goal: "muscle", availableEquipment: GYM }, care);
  assert.equal(canUseExercise(getExerciseDefinition("glute_bridge")!, profile), false);
  assert.equal(canUseExercise(getExerciseDefinition("glute_bridge")!, person()), true);
  for (const query of ["", "bench", "curl", "bridge", "fly"]) for (const id of ["machine_chest_press", "db_curl", "sit_to_stand"]) {
    const { suggested, others } = swapChoices(getExerciseDefinition(id)!, profile, [], query);
    assert.deepEqual([...suggested, ...others].filter((exercise) => LYING_MOVES.has(exercise.id)).map((exercise) => exercise.id), [], `${id} "${query}"`);
  }
  const plan = generateWorkout({ date: TODAY, profile, sessions: [] })!;
  const swapped = { ...plan, exercises: [{ ...getExerciseDefinition("dumbbell_bench")!, manualOverride: true, substitutedFor: plan.exercises[0].id }, ...plan.exercises.slice(1)] };
  assert.equal(workoutPlanMatchesProfile(swapped, profile), false);
  assert.ok(!preserveManualExerciseChoices(plan, swapped, profile).exercises.some((exercise) => LYING_MOVES.has(exercise.id)));
});

test("doctor hasn't said yes: only the easy recovery session, with nothing in it that says why", () => {
  for (const { plan, profile, what } of everyPlan({}, { condition: true, doctorOk: false }, ["beginner", "pro"])) {
    assert.equal(plan.sessionType, "recovery", what);
    assert.equal(plan.careKey, "easy");
    assert.doesNotMatch(JSON.stringify(plan), /pregnan|condition(?!ing|al)|doctor/i);
    assert.ok(workoutPlanMatchesProfile(plan, profile), what);
    assert.equal(workoutPlanMatchesProfile(plan, { ...profile, care: { condition: true, doctorOk: true } }), false, "a yes brings the training back");
  }
});

test("under 18: no set below 8 reps and no advice to add weight", () => {
  for (const { plan, profile, what } of everyPlan(born(15), {})) {
    checkSaved(plan, profile, what);
    for (const exercise of plan.exercises) {
      if (trackingOf(exercise).unit === "reps") assert.ok(Number.parseInt(exercise.reps, 10) >= MINOR_MIN_REPS, `${exercise.id} ${exercise.reps}: ${what}`);
      assert.doesNotMatch(`${exercise.progressionAdvice} ${exercise.loadGuidance}`, /load step|increment|load increase/, what);
    }
    assert.doesNotMatch(`${plan.description} ${plan.stage ?? ""} ${plan.generationReasons.join(" ")}`, /calorie|deficit|adding weight|add weight|load step/, what);
  }
  assert.deepEqual(["5", "5–8", "6–10 each leg", "8 each side", "10–12", "6-15"].map((reps) => atLeastReps(reps)), ["8–10", "8–10", "8–10 each leg", "8 each side", "10–12", "8–15"]);
});

test("a trainer's own exercise settings stay as they are", () => {
  const settings = { ...DEFAULT_TRAINER_RULE_SETTINGS, exerciseTemplates: [{ exerciseId: "barbell_bench", sets: 3, minReps: 5, maxReps: 6, restSeconds: 60 }] };
  const profile = person({ goal: "muscle", experience: "intermediate", availableEquipment: GYM, ...born(15) }, { pregnant: true, doctorOk: true });
  const plan = generateWorkout({ date: TODAY, profile, sessions: [], trainerRuleSettings: settings })!;
  const bench = plan.exercises.find((exercise) => exercise.id === "barbell_bench");
  assert.ok(bench, plan.exercises.map((exercise) => exercise.id).join());
  assert.equal(bench.reps, "5–6");
  assert.ok(bench.sets >= 3 && bench.restSeconds === 60);
  assert.ok(workoutPlanMatchesProfile(plan, profile));
});

test("everyone else: the plan is untouched", () => {
  const plan = generateWorkout({ date: TODAY, profile: person({ goal: "muscle" }), sessions: [] })!;
  assert.equal(plan.careKey, undefined);
  assert.equal(applyCare(plan, person({ goal: "muscle" }), () => ({})), plan);
});

test("Rozi's own workouts follow the same rules", () => {
  const profile = person({ availableEquipment: GYM, experience: "pro", goal: "muscle" }, { pregnant: true, doctorOk: true });
  for (const ask of ["leg day", "chest day", "back day", "full body workout", "core workout", "arm day"]) {
    const made = planWorkout(ask, profile, undefined, { care: careOf(profile, TODAY) });
    assert.ok(made, ask);
    for (const goal of ["muscle", "tone", "fatloss", undefined] as const) for (const experience of ["beginner", "intermediate", "advanced", "pro"] as const) {
      const young = person({ availableEquipment: GYM, goal, experience, ...born(16) });
      for (const item of planWorkout(ask, young, undefined, { care: careOf(young, TODAY) })!.routine.exercises) {
        if (trackingOf(getExerciseDefinition(item.exerciseId)!).unit === "reps") assert.ok(Number.parseInt(item.reps, 10) >= MINOR_MIN_REPS, `${ask} ${goal} ${experience} ${item.exerciseId} ${item.reps}`);
      }
    }
    assert.ok(made.routine.exercises.every((item) => !LYING_MOVES.has(item.exerciseId) && item.sets <= 2), `${ask}: ${made.routine.exercises.map((item) => item.exerciseId).join()}`);
  }
});

const store = new Map<string, string>();
afterEach(() => { store.clear(); delete (globalThis as { window?: unknown }).window; });
const phone = (blocked = false) => {
  const fail = () => { throw new Error("blocked"); };
  (globalThis as { window?: unknown }).window = { localStorage: blocked ? { getItem: fail, setItem: fail, removeItem: fail }
    : { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => void store.set(key, value), removeItem: (key: string) => void store.delete(key) } };
};

test("answers stay on the phone, belong to one account, and go at sign-out", () => {
  phone();
  store.set("rozfit-yoga-pregnant", "1");
  assert.deepEqual(careFromSnapshot(careSnapshot(), null), { pregnant: true }, "Yoga's switch counts");
  saveCare({ doctorOk: true }, null);
  assert.deepEqual(careFromSnapshot(careSnapshot(), "a"), { pregnant: true, doctorOk: true }, "a guest's answers come along at sign-in");
  saveCare({}, "a");
  assert.deepEqual(careFromSnapshot(careSnapshot(), "b"), {}, "never another account's");
  assert.deepEqual(careFromSnapshot(careSnapshot(), "a"), { pregnant: true, doctorOk: true });
  saveCare({ condition: true }, "b");
  assert.deepEqual(careFromSnapshot(careSnapshot(), "b"), { condition: true });
  assert.equal(store.has("rozfit-yoga-pregnant"), false);
  clearCare();
  assert.equal(careSnapshot(), "");
  store.set("rozfit-care", "not json");
  assert.deepEqual(careFromSnapshot(careSnapshot(), null), {});
});

test("a phone that blocks storage keeps the answers until the app closes", () => {
  phone(true);
  saveCare({ condition: true }, null);
  saveCare({ doctorOk: false, pregnant: true }, null);
  assert.deepEqual(careFromSnapshot(careSnapshot(), null), { pregnant: true, condition: true, doctorOk: false });
  clearCare();
  assert.equal(careSnapshot(), "");
});

test("bodyweight moves have no weight box unless a weight was used on them", () => {
  for (const id of ["wall_pushup", "glute_bridge", "pushup", "pullup", "bench_dips", "sit_to_stand", "calf_raise"]) assert.ok(isBodyweight(getExerciseDefinition(id)!), id);
  for (const id of ["dumbbell_bench", "leg_press", "lat_pulldown", "back_squat", "db_curl", "seated_leg_curl"]) assert.ok(!isBodyweight(getExerciseDefinition(id)!), id);
  const log = (loadKg: number | null) => [{ exerciseLogs: [{ exerciseId: "pushup", sets: [{ loadKg }] }] }] as unknown as WorkoutSession[];
  assert.ok(everLoaded("pushup", log(5)));
  assert.ok(!everLoaded("pushup", log(null)) && !everLoaded("pushup", log(0)) && !everLoaded("wall_pushup", log(5)));
});

test("a recovery day keeps the coach's mark, so it is not planned again and again", () => {
  const profile = person({ goal: "muscle", planAdjustments: { setDelta: 1, swaps: {} } as never });
  const plan = generateWorkout({ date: TODAY, profile, sessions: [], checkIn: { energy: 3, soreness: 1, pain: true, recovery: 3, discomfort: "", note: "" } })!;
  assert.equal(plan.sessionType, "recovery");
  assert.ok(workoutPlanMatchesProfile(plan, profile));
});
