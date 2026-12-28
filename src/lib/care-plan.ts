import { careOf, LYING_MOVES, MINOR_MIN_REPS, setByTrainer, type Care } from "./care.ts";
import { exerciseEquipmentIsAvailable, isExerciseAllowedForProfile } from "./exercise-library.ts";
import { getExerciseDefinition } from "./templates.ts";
import { trackingOf } from "./tracking.ts";
import type { ExerciseDefinition, MovementPattern, Profile, WorkoutPlan } from "./types.ts";

export const GENTLE_MAX_SETS = 2;
const GENTLE_MIN_REST = 90;
const FEWEST_MOVES = 3;

const PUSH = ["machine_chest_press", "wall_pushup"];
const PULL = ["seated_row", "machine_row", "band_row", "one_arm_db_row"];
const PULLDOWN = ["lat_pulldown", "band_row"];
const PRESS = ["machine_shoulder_press", "wall_slide"];
const LEGS = ["sit_to_stand", "calf_raise", "march_in_place"];
const CORE = ["wall_plank", "bird_dog", "dead_bug"];
const HIPS = ["glute_bridge", "sit_to_stand"];
const WALK = ["comfortable_walk", "march_in_place"];
const each = (ids: string, to: string[]) => ids.split(" ").map((id) => [id, to] as const);

/** The gentle plan's easier move for a harder one; the first that fits the equipment and isn't in the workout yet. */
const EASIER = new Map<string, string[]>([
  ...each("bodyweight_squat goblet_squat back_squat smith_squat hack_squat front_squat db_squat db_sumo_squat jump_squat wall_sit", LEGS),
  ...each("split_squat bodyweight_split_squat bulgarian_split_squat reverse_lunge step_up walking_lunge barbell_lunge db_lunge", LEGS),
  ...each("pushup incline_pushup knee_pushup wide_pushup close_grip_pushup barbell_bench dumbbell_bench incline_db_press barbell_incline_bench close_grip_bench db_floor_press decline_bench_press decline_db_press chest_dip bench_dips triceps_dip", PUSH),
  ...each("barbell_ohp pike_pushup arnold_press smith_shoulder_press", PRESS),
  ...each("barbell_row t_bar_row underhand_barbell_row inverted_row", PULL),
  ...each("pullup chinup wide_pullup neutral_grip_pullup assisted_pullup dead_hang", PULLDOWN),
  ...each("floor_plank plank side_plank hanging_knee_raise hanging_leg_raise captains_chair_leg_raise reverse_crunch crunch bicycle_crunch twisting_crunch lying_leg_raise russian_twist mountain_climber ab_wheel_rollout situp v_up cable_crunch machine_crunch", CORE),
  ...each("hip_thrust barbell_hip_thrust single_leg_glute_bridge dumbbell_rdl barbell_rdl single_leg_rdl conventional_deadlift sumo_deadlift db_deadlift kettlebell_deadlift good_morning kettlebell_swing", HIPS),
  ...each("slider_leg_curl", ["heel_dig_bridge", "calf_raise"]),
  ...each("interval_cardio jog run jumping_jack burpee high_knees jump_rope battle_ropes", WALK),
]);

/** Pregnancy: an upright move for one done lying down. Nothing here lies on the back or tummy (checked by a test). */
const UPRIGHT: Partial<Record<MovementPattern, string[]>> = {
  horizontal_push: PUSH,
  chest_fly: ["pec_deck", "wall_pushup"],
  horizontal_pull: [...PULL, "wall_slide"],
  vertical_pull: [...PULLDOWN, "wall_slide"],
  hip_extension: ["cable_glute_kickback", "machine_glute_kickback", "sit_to_stand", "march_in_place"],
  hamstring_curl: ["seated_leg_curl", "calf_raise", "march_in_place"],
  core: ["pallof_press", "wall_plank", "bird_dog"],
  arm_curl: ["db_curl", "hammer_curl", "ez_curl"],
  arm_extension: ["triceps_pushdown", "db_triceps_extension", "wall_pushup"],
};
/** Fills a workout that lost too many moves. */
const FILL = ["sit_to_stand", "wall_pushup", "calf_raise", "wall_slide", "march_in_place", "wall_plank"];

/** "5" → "8–10", "6–10 each leg" → "8–10 each leg"; sets already at 8 or more stay. */
export function atLeastReps(reps: string, least = MINOR_MIN_REPS): string {
  const match = reps.match(/^(\d+)(?:\s*[–-]\s*(\d+))?(.*)$/);
  if (!match || Number(match[1]) >= least) return reps;
  return `${least}–${Math.max(least + 2, Number(match[2] ?? 0))}${match[3]}`;
}

/** Whether a move may be picked for this person at all (Rozi's own workouts). */
export function fitsCare(exercise: ExerciseDefinition, care: Care): boolean {
  return (care.mode === "normal" || !EASIER.has(exercise.id)) && !(care.pregnant && LYING_MOVES.has(exercise.id));
}

/**
 * The last step of building a plan: easier moves, fewer sets, longer rests, no lying down, no low reps. Moves a trainer
 * set stay. The plan is saved to the account, so its words never say why.
 */
export function applyCare(plan: WorkoutPlan, profile: Profile, progress: (exercise: ExerciseDefinition) => Partial<ExerciseDefinition>): WorkoutPlan {
  const care = careOf(profile, plan.date);
  if (!care.key) return plan;
  if (plan.sessionType !== "training") return { ...plan, careKey: care.key };
  const gentle = care.mode === "gentle";
  const stays = (exercise: ExerciseDefinition) => setByTrainer(plan, exercise) || fitsCare(exercise, care);
  const used = new Set(plan.exercises.filter(stays).map((exercise) => exercise.id));
  // A steady chair is something everyone has, so sitting and standing up never needs it ticked in Settings.
  const usable = (exercise: ExerciseDefinition | undefined): exercise is ExerciseDefinition => Boolean(exercise) && !used.has(exercise!.id) && fitsCare(exercise!, care)
    && (exercise!.id === "sit_to_stand" || (isExerciseAllowedForProfile(exercise!, profile) && exerciseEquipmentIsAvailable(exercise!, profile)));
  const take = (ids: string[]) => {
    const found = ids.map((id) => getExerciseDefinition(id)).find(usable);
    if (found) used.add(found.id);
    return found;
  };

  const exercises = plan.exercises.flatMap((exercise) => {
    if (stays(exercise)) return [exercise];
    const pattern = exercise.movementPattern ?? getExerciseDefinition(exercise.id)?.movementPattern;
    const easier = take([...(EASIER.get(exercise.id) ?? []), ...(care.pregnant && pattern ? UPRIGHT[pattern] ?? [] : [])]);
    if (!easier) return [];
    return [{ ...easier, ...progress(easier), sets: easier.category === "conditioning" ? easier.sets : exercise.sets, substitutedFor: exercise.substitutedFor ?? exercise.id,
      selectionReason: `${easier.name} replaces ${exercise.name} in the gentle plan.` }];
  });
  while (gentle && exercises.length < FEWEST_MOVES) {
    const extra = take(FILL);
    if (!extra) break;
    exercises.push({ ...extra, ...progress(extra), selectionReason: "Part of the gentle plan." });
  }

  return {
    ...plan,
    careKey: care.key,
    // Stage names talk about load steps and pushing the pace.
    ...(plan.stage ? { stage: gentle ? "Gentle" : "Learning" } : {}),
    // The usual text can talk about eating less or adding weight.
    description: gentle ? "An easier session with longer rests. Every rep should feel smooth, and you should be able to talk the whole time." : "Learn each move first. Smooth, comfortable reps count more than weight.",
    exercises: exercises.map((exercise) => {
      if (setByTrainer(plan, exercise)) return exercise;
      const lifting = exercise.category !== "conditioning";
      return {
        ...exercise,
        ...(gentle && lifting ? { sets: Math.min(GENTLE_MAX_SETS, exercise.sets), restSeconds: Math.max(GENTLE_MIN_REST, exercise.restSeconds + 30) } : {}),
        ...(care.minor && trackingOf(exercise).unit === "reps" ? { reps: atLeastReps(exercise.reps) } : {}),
        // Nobody under 18, or with a gentle plan, is told to add weight. After pain the usual "ease off" words stay.
        ...(exercise.progressionAction !== "repeat_or_reduce" ? {
          progressionAction: "choose_comfortable_load" as const,
          progressionAdvice: "Keep every rep smooth and comfortable. There is no need to add weight.",
          loadGuidance: "Use a light weight you can control for every rep, or none.",
        } : {}),
      };
    }),
    generationReasons: [...plan.generationReasons,
      ...(gentle ? [`Gentle plan: at most ${GENTLE_MAX_SETS} sets, longer rests and easier moves.`] : []),
      ...(care.minor ? [`Sets of ${MINOR_MIN_REPS} or more reps: learn the move first, weight comes much later.`] : [])],
  };
}
