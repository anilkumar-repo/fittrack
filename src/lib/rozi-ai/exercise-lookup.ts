// ---------- Rozi: finding a library exercise by name, and its card ----------
//
// Shared by Rozi AI's tools (on the server) and the answers worked out on the phone, so both show the same exercise.

import { exactExerciseMatch, exerciseEquipmentIsAvailable, exerciseSearchRank, getExerciseReferenceInstructions, getSafeExerciseAlternatives, isDeadliftVariation, isExerciseAllowedForProfile } from "../exercise-library.ts";
import { EXERCISE_LIBRARY } from "../templates.ts";
import type { ExerciseDefinition, Profile, WorkoutSession } from "../types";
import type { RoziCard } from "./cards.ts";

const COMMON_VERSION = /^(barbell|dumbbell|bodyweight)\b/i;
const SPECIALTY_VERSION = /^(hack|smith|wrist|reverse|assisted|sliding|supported|incline|prone|ez-bar|landmine|straight-arm)\b/i;

/**
 * The library exercise the person named ("bench", "squats", "pull ups", "RDL"), or null. Only a real name match
 * counts — Rozi must never explain a different exercise than the one asked about. An exact name wins; among several
 * matches it prefers one the person has logged, then one their equipment allows, then a common version
 * (barbell / dumbbell / bodyweight) over a specialty one, then the shorter name.
 */
export function findExercise(query: string, ctx?: { planningProfile: Profile; sessions: WorkoutSession[] }): ExerciseDefinition | null {
  const cleaned = query.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9\s-]/g, " ").replace(/\b(the|my|an?|exercises?|how to do|do)\b/g, " ").replace(/\s+/g, " ").trim();
  if (cleaned.length < 2) return null;
  const singular = cleaned.split(" ").map((word) => (word.length > 2 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word)).join(" ");
  // Other names ("RDL", "OHP", "pull ups") are on the exercises themselves (exercise-taxonomy.ts) and match like a name.
  const tries = [...new Set([cleaned, singular])];
  const logged = new Set(ctx?.sessions.flatMap((session) => session.exerciseLogs.filter((log) => log.sets.some((set) => set.completed)).map((log) => log.exerciseId)) ?? []);
  const score = (exercise: ExerciseDefinition) => [
    logged.has(exercise.id) ? 0 : 1,
    ctx && !exerciseEquipmentIsAvailable(exercise, ctx.planningProfile) ? 1 : 0,
    COMMON_VERSION.test(exercise.name) ? 0 : SPECIALTY_VERSION.test(exercise.name) ? 2 : 1,
    exercise.name.split(/\s+/).length,
  ];
  for (const attempt of tries) {
    // "Decline chest press (machine)" typed without the brackets is still that exercise, not the plain chest press.
    const exact = exactExerciseMatch(EXERCISE_LIBRARY, attempt) ?? EXERCISE_LIBRARY.find((exercise) => exercise.name.toLowerCase().replace(/[^a-z0-9\s-]/g, "") === attempt);
    if (exact) return exact;
    const named = EXERCISE_LIBRARY.filter((exercise) => exerciseSearchRank(exercise, attempt) === 0).sort((a, b) => {
      const [x, y] = [score(a), score(b)];
      for (let index = 0; index < x.length; index++) if (x[index] !== y[index]) return x[index] - y[index];
      return a.name.localeCompare(b.name);
    });
    if (named[0]) return named[0];
  }
  return null;
}

const SHOW_CUE = /\b(show|how (do|to|should|can)|demo\w*|explain|teach|videos?|form|technique)\b/;
const SHOW_WORDS = /\b(show|me|us|how|do|does|to|should|can|could|would|you|i|we|please|perform|demo\w*|explain|teach|videos?|pictures?|of|for|with|form|technique|proper\w*|correct\w*|right|way|workouts?|exercises?|steps|it)\b/g;

/**
 * The exercise a message asks to see ("Show the sliding leg curl", "how do I do hip thrusts?"), or null. Without a
 * "show" or "how" word, only the exercise's exact name counts, so other questions are never mistaken for one.
 */
export function exerciseAsked(message: string, ctx?: { planningProfile: Profile; sessions: WorkoutSession[] }): ExerciseDefinition | null {
  const text = message.toLowerCase().replace(/[?!.,]/g, " ").replace(/\s+/g, " ").trim();
  if (!SHOW_CUE.test(text)) return exactExerciseMatch(EXERCISE_LIBRARY, text) ?? null;
  return findExercise(text.replace(SHOW_WORDS, " "), ctx);
}

/** The card for one exercise. A deadlift the trainer hasn't approved shows no steps, like in the exercise guide. */
export function exerciseCard(exercise: ExerciseDefinition, profile: Profile): Extract<RoziCard, { type: "exercise" }> {
  const restricted = isDeadliftVariation(exercise) && !isExerciseAllowedForProfile(exercise, profile);
  return {
    type: "exercise", id: exercise.id, name: exercise.name, muscles: exercise.targetMuscles, equipment: exercise.equipment,
    steps: restricted ? [] : getExerciseReferenceInstructions(exercise).slice(0, 8), cues: restricted ? [] : exercise.cues.slice(0, 4),
    allowed: isExerciseAllowedForProfile(exercise, profile) && exerciseEquipmentIsAvailable(exercise, profile),
    alternatives: getSafeExerciseAlternatives(exercise, profile).map((item) => ({ name: item.name, equipment: item.equipment })),
  };
}
