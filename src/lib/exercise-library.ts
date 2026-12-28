import { EQUIPMENT_OPTIONS, EXERCISE_LIBRARY, getExerciseDefinition } from "./templates.ts";
import { musclesFor, TARGET_MUSCLE_LABELS, VARIATION_GROUPS } from "./exercise-taxonomy.ts";
import { coachKeyOf } from "./coach-key.ts";
import { planMatchesCare } from "./care.ts";
import type { EquipmentKey, ExerciseDefinition, ExerciseDifficulty, MovementPattern, Profile, TargetMuscle, WorkoutPlan } from "./types.ts";

export const MOVEMENT_PATTERN_LABELS: Record<MovementPattern, string> = {
  squat: "Squat",
  single_leg: "Single leg",
  horizontal_push: "Horizontal push",
  vertical_push: "Vertical push",
  horizontal_pull: "Horizontal pull",
  vertical_pull: "Vertical pull",
  hip_extension: "Hip extension",
  hamstring_curl: "Hamstring curl",
  core: "Core",
  carry: "Carry / conditioning",
  recovery: "Recovery",
  shoulder_raise: "Shoulder raise",
  chest_fly: "Chest fly",
  arm_curl: "Curl (biceps / forearms)",
  arm_extension: "Triceps extension",
  knee_extension: "Leg extension",
  calf_raise: "Calf raise",
  cardio: "Cardio",
};

export const NO_EQUIPMENT_FILTER = "no_equipment";

export interface ExerciseLibraryFilters {
  query?: string;
  category?: string;
  /** A TargetMuscle value (e.g. "chest"); matches any muscle the exercise works. */
  muscleGroup?: string;
  movementPattern?: string;
  equipment?: string;
  difficulty?: string;
  /** A body area from BODY_AREAS; "full" or empty shows everything. */
  area?: string;
}

export type BodyArea = "full" | "upper" | "lower" | "core";

/** The library's body-area cards, each a set of movement patterns. */
export const BODY_AREAS: Array<{ id: BodyArea; label: string; patterns: MovementPattern[] | null }> = [
  { id: "full", label: "Full body", patterns: null },
  { id: "upper", label: "Upper body", patterns: ["horizontal_push", "vertical_push", "horizontal_pull", "vertical_pull", "shoulder_raise", "chest_fly", "arm_curl", "arm_extension"] },
  { id: "lower", label: "Lower body", patterns: ["squat", "single_leg", "hip_extension", "hamstring_curl", "knee_extension", "calf_raise"] },
  { id: "core", label: "Core & cardio", patterns: ["core", "carry", "recovery", "cardio"] },
];

export function exerciseInArea(exercise: Pick<ExerciseDefinition, "movementPattern">, area: string): boolean {
  const patterns = BODY_AREAS.find((item) => item.id === area)?.patterns;
  if (!patterns) return true;
  return Boolean(exercise.movementPattern && patterns.includes(exercise.movementPattern));
}

export interface ExerciseLibraryFilterOptions {
  muscleGroups: Array<{ key: TargetMuscle; label: string }>;
  movementPatterns: Array<{ key: MovementPattern; label: string }>;
  equipment: Array<{ key: EquipmentKey | typeof NO_EQUIPMENT_FILTER; label: string }>;
  difficulties: ExerciseDifficulty[];
}

/** An exercise's controlled muscles (old saved copies without them are worked out from the muscle text). */
export function exerciseMuscles(exercise: Pick<ExerciseDefinition, "muscles" | "targetMuscles">): TargetMuscle[] {
  return exercise.muscles?.length ? exercise.muscles : musclesFor(exercise.targetMuscles ?? []);
}

function normalize(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().trim();
}

export function isDeadliftVariation(exercise: Pick<ExerciseDefinition, "id" | "name" | "restriction">): boolean {
  if (exercise.restriction === "trainer_deadlift_approval") return true;
  const normalized = `${exercise.id} ${exercise.name}`.replaceAll("_", " ").replaceAll("-", " ");
  return /\bdeadlift\b|\brdl\b|stiff\s*leg(?:ged)?/i.test(normalized);
}

export function isExerciseAllowedForProfile(exercise: ExerciseDefinition, profile: Profile): boolean {
  return !isDeadliftVariation(exercise) || (profile.deadliftEnabled === true && (!profile.deadliftLightOnly || LIGHT_DEADLIFTS.has(exercise.id)));
}

/** The deadlifts an Intermediate starts with; the barbell and single-leg ones come later (deadlifts.ts). */
const LIGHT_DEADLIFTS = new Set(["dumbbell_rdl", "db_deadlift", "kettlebell_deadlift"]);

/** Every equipment set that lets someone do the exercise: the required one, then any alternatives. */
export function equipmentSets(exercise: Pick<ExerciseDefinition, "requiredEquipment" | "equipmentAlternatives">): EquipmentKey[][] {
  return [exercise.requiredEquipment ?? [], ...(exercise.equipmentAlternatives ?? [])];
}

/** Whether the listed equipment covers the exercise (its required equipment, or one of its alternatives). */
export function hasEquipmentFor(exercise: Pick<ExerciseDefinition, "requiredEquipment" | "equipmentAlternatives">, available: EquipmentKey[]): boolean {
  return equipmentSets(exercise).some((set) => set.every((item) => available.includes(item)));
}

export function exerciseEquipmentIsAvailable(exercise: ExerciseDefinition, profile: Profile): boolean {
  if (!(exercise.requiredEquipment ?? []).length) return true;
  return profile.equipmentAvailability === "verified" && hasEquipmentFor(exercise, profile.availableEquipment);
}

export function workoutPlanMatchesProfile(plan: WorkoutPlan, profile: Profile): boolean {
  // A plan made for a different goal (plans without a goal belong to "general") is planned again.
  const planGoal = plan.goal ?? "general";
  const profileGoal = profile.goal === "muscle" || profile.goal === "tone" || profile.goal === "fatloss" ? profile.goal : "general";
  if (planGoal !== profileGoal) return false;
  // R14: built before (or without) the coach changes the person has now → plan it again.
  if ((plan.coachKey ?? "") !== coachKeyOf(profile)) return false;
  // Built before a birthday, or before the gentle plan or a health switch changed → plan it again.
  if (!planMatchesCare(plan, profile)) return false;
  // The gentle plan uses a chair without asking for it in the equipment list (care-plan.ts).
  return plan.exercises.every((exercise) => isExerciseAllowedForProfile(exercise, profile)
    && (exerciseEquipmentIsAvailable(exercise, profile) || (exercise.id === "sit_to_stand" && Boolean(plan.careKey))));
}

export function getExerciseLibraryFilterOptions(
  exercises: ExerciseDefinition[] = EXERCISE_LIBRARY,
  profile: Profile,
): ExerciseLibraryFilterOptions {
  const allowed = exercises.filter((exercise) => isExerciseAllowedForProfile(exercise, profile));
  const muscles = new Set<TargetMuscle>();
  const patterns = new Set<MovementPattern>();
  const equipment = new Set<EquipmentKey>();
  const difficulties = new Set<ExerciseDifficulty>();
  let hasNoExternalEquipment = false;

  for (const exercise of allowed) {
    exerciseMuscles(exercise).forEach((muscle) => muscles.add(muscle));
    if (exercise.movementPattern) patterns.add(exercise.movementPattern);
    if (exercise.difficulty) difficulties.add(exercise.difficulty);
    const required = exercise.requiredEquipment ?? [];
    if (required.length) equipmentSets(exercise).flat().forEach((item) => equipment.add(item));
    else hasNoExternalEquipment = true;
  }

  const labels = new Map(EQUIPMENT_OPTIONS.map((option) => [option.id, option.label]));
  return {
    muscleGroups: [...muscles].map((key) => ({ key, label: TARGET_MUSCLE_LABELS[key] })).sort((a, b) => a.label.localeCompare(b.label)),
    movementPatterns: [...patterns].sort((a, b) => MOVEMENT_PATTERN_LABELS[a].localeCompare(MOVEMENT_PATTERN_LABELS[b])).map((key) => ({ key, label: MOVEMENT_PATTERN_LABELS[key] })),
    equipment: [
      ...(hasNoExternalEquipment ? [{ key: NO_EQUIPMENT_FILTER as typeof NO_EQUIPMENT_FILTER, label: "No external equipment" }] : []),
      ...[...equipment].sort((a, b) => (labels.get(a) ?? a).localeCompare(labels.get(b) ?? b)).map((key) => ({ key, label: labels.get(key) ?? key })),
    ],
    difficulties: [...difficulties].sort(),
  };
}

export function filterExerciseLibrary(
  exercises: ExerciseDefinition[],
  profile: Profile,
  filters: ExerciseLibraryFilters = {},
): ExerciseDefinition[] {
  const query = correctSearch(filters.query ?? "");
  const muscleGroup = filters.muscleGroup ?? "";
  const pattern = filters.movementPattern ?? "";
  const equipment = filters.equipment ?? "";
  const difficulty = filters.difficulty ?? "";
  const category = normalize(filters.category ?? "all");
  // Only the best level of match shows: name / muscles / equipment first; if none, the movement type; if none,
  // the how-to text. So "biceps" lists curls and rows, not wrist curls (an arm-curl movement) or moves whose tips
  // happen to mention biceps. Decided across the whole library, so every category tab follows the same rule.
  const ranks = query ? new Map(exercises.map((exercise) => [exercise.id, exerciseSearchRank(exercise, query)])) : null;
  const tier = (rank: number) => (rank <= 2 ? 0 : rank === 3 ? 1 : 2);
  const bestTier = ranks ? Math.min(3, ...exercises.filter((exercise) => isExerciseAllowedForProfile(exercise, profile))
    .map((exercise) => ranks.get(exercise.id)).filter((rank): rank is number => rank !== null && rank !== undefined).map(tier)) : 0;

  return exercises.filter((exercise) => {
    if (!isExerciseAllowedForProfile(exercise, profile)) return false;
    if (category && category !== "all" && normalize(exercise.category) !== category) return false;
    if (muscleGroup && !exerciseMuscles(exercise).includes(muscleGroup as TargetMuscle)) return false;
    if (pattern && exercise.movementPattern !== pattern) return false;
    if (equipment === NO_EQUIPMENT_FILTER && (exercise.requiredEquipment ?? []).length > 0) return false;
    if (equipment && equipment !== NO_EQUIPMENT_FILTER && !equipmentSets(exercise).some((set) => set.includes(equipment as EquipmentKey))) return false;
    if (difficulty && exercise.difficulty !== difficulty) return false;
    if (filters.area && !exerciseInArea(exercise, filters.area)) return false;
    if (!ranks) return true;
    const rank = ranks.get(exercise.id) ?? null;
    return rank !== null && tier(rank) === bestTier;
  });
}

// ---------- Search ----------

/** Everyday short names people type for muscles. */
const SEARCH_ALIASES: Record<string, string[]> = {
  abs: ["abs", "core", "abdominals", "obliques"], core: ["core", "abs", "abdominals", "obliques"],
  quads: ["quadriceps"], hams: ["hamstrings"], delts: ["shoulders"], pecs: ["chest"], bis: ["biceps"], tris: ["triceps"], butt: ["glutes"],
  stomach: ["core", "abs", "abdominals", "obliques"], belly: ["core", "abs", "abdominals", "obliques"], tummy: ["core", "abs", "abdominals", "obliques"],
  bum: ["glutes"], calf: ["calf", "calves"], calves: ["calf", "calves"], back: ["back", "lats"], legs: ["legs", "quadriceps", "hamstrings", "glutes", "calves"], arms: ["biceps", "triceps", "forearms"],
};

/** Cutting the "s" would make these match inside other words ("lat" in "lateral raise", "ab" in "cable"). */
const KEEP_S = new Set(["abs", "lats", "traps"]);

/** One spelling for a word: "squats" and "squat", "presses" and "press", "flies" and "fly". */
function singular(word: string): string {
  if (KEEP_S.has(word) || !/[^s]s$/.test(word) || (word.length < 4 && word !== "ups")) return word;
  if (/(ch|sh|ss|x)es$/.test(word)) return word.slice(0, -2);
  return /[^aeiou]ies$/.test(word) ? `${word.slice(0, -3)}y` : word.slice(0, -1);
}
const splitWords = (value: string) => normalize(value).replace(/['’]/g, "").split(/[\s\-‐-―/]+/).filter(Boolean);
/** Text as search compares it: no accents, dashes as spaces, no plurals. */
const fold = (value: string) => splitWords(value).map(singular).join(" ");
const joined = (value: string) => value.replaceAll(" ", "");

interface SearchText { name: string; aliases: string[]; mainMuscle: string; strong: string; withPattern: string; text: string }
const searchTexts = new WeakMap<ExerciseDefinition, SearchText>();
/** Kept per exercise: every key press compares the whole library several times. */
function searchText(exercise: ExerciseDefinition): SearchText {
  const known = searchTexts.get(exercise);
  if (known) return known;
  const strong = fold([exercise.name, exercise.equipment, exercise.category, ...exercise.targetMuscles].join(" "));
  const withPattern = fold([strong, exercise.movementPattern ? MOVEMENT_PATTERN_LABELS[exercise.movementPattern] : ""].join(" "));
  const made = {
    name: fold(exercise.name), aliases: (exercise.aliases ?? []).map(fold), mainMuscle: fold(exercise.targetMuscles[0] ?? ""), strong, withPattern,
    text: fold([withPattern, ...exercise.instructions, ...exercise.cues, ...exercise.cautionNotes].join(" ")),
  };
  searchTexts.set(exercise, made);
  return made;
}

/**
 * How well an exercise matches a search, best first: 0 the name or a whole other name it goes by ("OHP", "military
 * press"), 1 its main muscle or part of another name ("walk" in "farmers walk"), 2 another muscle it works,
 * its equipment or category, 3 its movement type, 4 only its how-to text. null = no match. Every word of a longer
 * search must match. Plurals, dashes and joined words ("pushups") count as the same word.
 */
export function exerciseSearchRank(exercise: ExerciseDefinition, rawQuery: string): number | null {
  const typed = splitWords(rawQuery);
  if (!typed.length) return 0;
  const query = typed.map(singular).join(" ");
  const words = typed.map((word) => (SEARCH_ALIASES[word] ?? [word]).map(fold));
  const all = (text: string) => words.every((terms) => terms.some((term) => text.includes(term)));
  const { name, aliases, mainMuscle, strong, withPattern, text } = searchText(exercise);
  if (name.includes(query) || all(name)) return 0;
  // "pushup", "benchpress": the same letters without the space (short searches would match across words by chance).
  const compact = joined(query);
  if (compact.length >= 5 && joined(name).includes(compact)) return 0;
  // A whole other name, or a longer one inside the search ("military press form"); a one-word name ("walk") must be the
  // whole search, so "farmers walk" doesn't also find the comfortable walk.
  if (aliases.some((alias) => alias === query || joined(alias) === compact || (alias.includes(" ") && ` ${query} `.includes(` ${alias} `)))) return 0;
  if (mainMuscle && all(mainMuscle)) return 1;
  if (aliases.some((alias) => alias.includes(query) || all(alias))) return 1;
  if (all(strong)) return 2;
  if (all(withPattern)) return 3;
  return all(text) ? 4 : null;
}

/** Letters to change, add, drop or swap with their neighbour to get from one word to the other. */
function typoDistance(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i ? (j ? 0 : i) : j)));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
  }
  return rows[a.length][b.length];
}

/** Double letters count once, so "dumbel" is as close as "dumbell". */
const single = (word: string) => word.replace(/(.)\1/g, "$1");

/** Every word in the names, muscles and equipment, with how many exercises use it. */
let searchWords: Map<string, number> | null = null;

/**
 * The search with small typos put right ("dumbell" → "dumbbell"). Only words the library doesn't know are changed, so
 * a real word is never swapped for another. For search boxes only: Rozi treats a name match as certain, so she never guesses.
 */
export function correctSearch(rawQuery: string): string {
  return splitWords(rawQuery).map((word) => {
    if (word.length < 4 || SEARCH_ALIASES[word] || EXERCISE_LIBRARY.some((exercise) => exerciseSearchRank(exercise, word) !== null)) return word;
    if (!searchWords) {
      searchWords = new Map(Object.keys(SEARCH_ALIASES).map((known) => [known, 1]));
      for (const exercise of EXERCISE_LIBRARY) {
        const { strong, aliases } = searchText(exercise);
        for (const known of new Set([strong, ...aliases].join(" ").split(/[^a-z]+/))) if (known.length > 2) searchWords.set(known, (searchWords.get(known) ?? 0) + 1);
      }
    }
    const wrong = single(singular(word));
    const allowed = wrong.length >= 8 ? 2 : 1;
    let best = { word, distance: allowed + 1, uses: 0 };
    for (const [known, uses] of searchWords) {
      const letters = single(known);
      if (letters[0] !== wrong[0] || Math.abs(letters.length - wrong.length) > allowed) continue;
      const distance = typoDistance(wrong, letters);
      if (distance < best.distance || (distance === best.distance && distance <= allowed && uses > best.uses)) best = { word: known, distance, uses };
    }
    return best.word;
  }).join(" ");
}

/** The exercise whose name, or one of whose other names, is exactly what was typed ("walk", "OHP"), if any. */
export function exactExerciseMatch(exercises: ExerciseDefinition[], rawQuery: string): ExerciseDefinition | undefined {
  const query = fold(rawQuery);
  if (!query) return undefined;
  return exercises.find((exercise) => searchText(exercise).name === query) ?? exercises.find((exercise) => searchText(exercise).aliases.includes(query));
}

/** Search results in order: best matches (name or main muscle) first, then the rest; A–Z within each. */
export function rankSearchResults(exercises: ExerciseDefinition[], rawQuery: string): Array<{ exercise: ExerciseDefinition; best: boolean }> {
  const query = correctSearch(rawQuery);
  return exercises
    .map((exercise) => ({ exercise, rank: exerciseSearchRank(exercise, query) ?? 5 }))
    .sort((a, b) => a.rank - b.rank || a.exercise.name.localeCompare(b.exercise.name))
    .map(({ exercise, rank }) => ({ exercise, best: rank <= 1 }));
}

export function getSafeExerciseAlternatives(
  exercise: ExerciseDefinition,
  profile: Profile,
  otherSessionExercises: ExerciseDefinition[] = [],
): ExerciseDefinition[] {
  const source = getExerciseDefinition(exercise.id) ?? exercise;
  if (!isExerciseAllowedForProfile(source, profile) || !source.movementPattern) return [];

  const occupiedIds = new Set(otherSessionExercises.map((item) => item.id));
  const occupiedPatterns = new Set(otherSessionExercises.map((item) => item.movementPattern).filter((item): item is MovementPattern => Boolean(item)));
  const fallback = source.fallbackId ? getExerciseDefinition(source.fallbackId) : undefined;
  const candidates = [
    ...(fallback ? [fallback] : []),
    // Versions of the same movement first (R7), then the rest A–Z.
    ...EXERCISE_LIBRARY.filter((candidate) => candidate.id !== source.id && candidate.id !== fallback?.id)
      .sort((a, b) => Number(b.variationGroup === source.variationGroup && Boolean(source.variationGroup)) - Number(a.variationGroup === source.variationGroup && Boolean(source.variationGroup)) || a.name.localeCompare(b.name)),
  ];
  const seen = new Set<string>();

  const usable = candidates.filter((candidate) => {
    const candidatePattern = candidate.movementPattern;
    if (seen.has(candidate.id) || candidate.id === source.id || !candidatePattern || candidatePattern !== source.movementPattern) return false;
    seen.add(candidate.id);
    if (occupiedIds.has(candidate.id) || occupiedPatterns.has(candidatePattern)) return false;
    return isExerciseAllowedForProfile(candidate, profile) && exerciseEquipmentIsAvailable(candidate, profile);
  });
  // Four choices, mixed (2026-11-25, after the library grew): the easier fallback, then the closest versions of the
  // same movement in the group's own "closest first" order (not A–Z, so niche ones like decline presses come last),
  // and always room for something different — at most 2 versions when a fallback is shown, 3 otherwise.
  const sameGroup = (candidate: ExerciseDefinition) => Boolean(source.variationGroup) && candidate.variationGroup === source.variationGroup && candidate.id !== fallback?.id;
  const groupOrder = VARIATION_GROUPS[source.variationGroup ?? ""] ?? [];
  const rank = (candidate: ExerciseDefinition) => { const index = groupOrder.indexOf(candidate.id); return index < 0 ? groupOrder.length : index; };
  const versions = usable.filter(sameGroup).sort((a, b) => rank(a) - rank(b));
  const others = usable.filter((candidate) => !sameGroup(candidate));
  const maxVersions = fallback && others.includes(fallback) ? 2 : 3;
  const keptVersions = versions.slice(0, others.length > (fallback && others.includes(fallback) ? 1 : 0) ? maxVersions : 4);
  const picked = [...others.filter((candidate) => candidate === fallback), ...keptVersions, ...others.filter((candidate) => candidate !== fallback)].slice(0, 4);
  return picked.map((candidate) => ({
    ...candidate,
    selectionReason: `Same-pattern alternative to ${source.name}; uses ${candidate.equipment.toLocaleLowerCase()} and respects the current exercise restrictions.`,
  }));
}

export function getExerciseReferenceInstructions(exercise: ExerciseDefinition): string[] {
  const instructions = exercise.instructions?.filter((step) => typeof step === "string" && step.trim().length > 0) ?? [];
  if (instructions.length) return instructions;
  const cues = exercise.cues?.filter((step) => typeof step === "string" && step.trim().length > 0) ?? [];
  if (cues.length) return cues;
  return ["Use a comfortable setup and ask your trainer to demonstrate the movement before you begin."];
}
