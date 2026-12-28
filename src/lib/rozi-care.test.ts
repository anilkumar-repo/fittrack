import assert from "node:assert/strict";
import test from "node:test";
import { fitsCare } from "./care-plan.ts";
import { careOf, type CareAnswers } from "./care.ts";
import { createDemoState } from "./demo-data.ts";
import { swapSuggestion } from "./exercise-swap.ts";
import { generateWorkout } from "./planner.ts";
import type { RoziCard } from "./rozi-ai/cards.ts";
import { ACTION_TYPES } from "./rozi-ai/actions/action-types.ts";
import { keptOnPhone, offersTraining } from "./rozi-care.ts";
import type { Profile } from "./types.ts";

const TODAY = "2026-12-28";
const someone = (care: CareAnswers): Profile => ({ ...createDemoState().profile, birthDate: "1990-05-01", birthYear: undefined, trainingDays: [0, 1, 2, 3, 4, 5, 6], trainingStartDate: TODAY, care });
const CAREFUL: CareAnswers[] = [{ pregnant: true }, { condition: true }, { condition: true, doctorOk: false }, { pregnant: true, doctorOk: true }, { gentle: true }];

test("training, health and pain questions stay on the phone for anyone on a careful plan", () => {
  const questions = ["Plan me a 30 min leg workout", "swap squats with lunges", "What’s my workout today?", "make it shorter", "something different", "give me something for my belly", "how do I do push-ups", "I'm pregnant, is this safe?",
    "my knee hurts", "can I go running", "yes, do it", "20 minutes", "aaj kya karna chahiye", "आज क्या करूँ", "ఈ రోజు ఏమి చేయాలి", "mujhe dard hai"];
  for (const answers of CAREFUL) for (const question of questions) assert.equal(keptOnPhone(careOf(someone(answers), TODAY), question), true, question);
  for (const question of ["How is my streak?", "How much water today?", "Why is sleep important?", "What should I eat for breakfast?"]) assert.equal(keptOnPhone(careOf(someone({ gentle: true }), TODAY), question), false, question);
  for (const question of questions) assert.equal(keptOnPhone(careOf(someone({}), TODAY), question), false, question);
});

test("AI cards that offer training are found, the others stay", () => {
  const card = (value: unknown) => offersTraining(value as RoziCard);
  for (const type of ["plan", "swap", "goal"]) assert.equal(card({ type }), true, type);
  assert.deepEqual(ACTION_TYPES.filter((type) => card({ type: "action", action: { type } })), ["swap_exercise", "start_plan_today", "save_routine"]);
  assert.deepEqual(["planned", "in_progress", "completed"].map((status) => card({ type: "workout", status })), [true, false, false]);
  for (const type of ["progress", "recovery", "stat", "memory", "exercise", "goal_progress"]) assert.equal(card({ type }), false, type);
});

test("Rozi's swaps on the phone follow the careful plan", () => {
  for (const answers of CAREFUL.filter((item) => item.doctorOk !== false)) {
    const profile = { ...someone(answers), equipmentAvailability: "verified" as const, availableEquipment: ["dumbbells", "bench", "barbell", "rack", "mat", "gym_machines"] as Profile["availableEquipment"] };
    const care = careOf(profile, TODAY);
    const plan = generateWorkout({ date: TODAY, profile, sessions: [] })!;
    for (const exercise of plan.exercises) {
      const { options, replacementNotAllowed } = swapSuggestion(undefined, plan, profile, { exercise: exercise.name, replacement: "barbell back squat" }, care);
      assert.ok(options.every((item) => fitsCare(item, care)), `${exercise.name}: ${options.map((item) => item.id)}`);
      assert.ok(replacementNotAllowed);
    }
  }
});
