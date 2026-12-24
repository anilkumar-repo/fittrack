import { isAdultOn } from "./discover.ts";
import { isDeadliftVariation } from "./exercise-library.ts";
import { LEVELS, levelOf, levelProgress, type LevelRequirement } from "./levels.ts";
import { getExerciseDefinition } from "./templates.ts";
import type { ExerciseDefinition, Profile, WorkoutSession } from "./types";

/**
 * Who may do deadlifts (2026-12-24). With an active trainer, the trainer always decides. Without one, an adult can
 * unlock them: at Advanced or Pro by confirming their experience (all of them), at Intermediate after enough logged hip
 * workouts and pain-free days (light ones first, the barbell ones after enough light deadlift workouts).
 * The database guard (20261224120000_deadlift_self_unlock.sql) checks the confirmation and the trainer rule when a
 * workout is saved; level, age and progress are checked here.
 */
export const HIP_WORKOUTS_NEEDED = 6;
export const LIGHT_WORKOUTS_NEEDED = 6;
const PAUSE_AFTER_PAIN_DAYS = 14;
const LONG_BREAK_DAYS = 42;

export const DEADLIFT_CHECKLIST = ["Keep your back flat from start to finish.", "Keep the weight close to your legs.", "Push your hips back, with soft knees.", "Stop the set if your back rounds or anything hurts."];

export function withDeadliftAccess(profile: Profile, trainerApproved: boolean, trainerLinked: boolean, today: string): Profile {
  const self = !trainerApproved && !trainerLinked && Boolean(profile.deadliftConfirmedOn) && isAdultOn(profile, today);
  return { ...profile, deadliftEnabled: trainerApproved || self, deadliftBy: trainerApproved ? "trainer" : self ? "self" : undefined };
}

const belowAdvanced = (profile: Profile) => LEVELS.indexOf(levelOf(profile)) < LEVELS.indexOf("advanced");
const daysBetween = (later: string, earlier: string) => Math.round((Date.parse(later) - Date.parse(earlier)) / 86_400_000);
const hadPain = (session: WorkoutSession) => Boolean(session.checkIn?.pain || session.review?.discomfort);
const isDeadlift = (id: string) => { const move = getExerciseDefinition(id); return Boolean(move && isDeadliftVariation(move)); };
/** Thrusts, bridges, back extensions and hinges; glute kickbacks don't prepare the back for a deadlift. */
const isHipMove = (id: string) => getExerciseDefinition(id)?.movementPattern === "hip_extension" && !id.includes("kickback");

function workoutsWith(sessions: WorkoutSession[], counts: (id: string) => boolean): WorkoutSession[] {
  return sessions.filter((session) => !session.sampleData && session.status === "completed"
    && session.exerciseLogs.some((log) => counts(log.exerciseId) && log.sets.some((set) => set.completed)));
}

/** How far someone is on the way to light deadlifts, and from there to the barbell ones. */
export function deadliftProgress(sessions: WorkoutSession[], today: string): { hipWorkouts: number; lightWorkouts: number; recentPain: boolean; earnedLight: boolean } {
  const hipWorkouts = workoutsWith(sessions, isHipMove).length;
  const recentPain = sessions.some((session) => !session.sampleData && hadPain(session) && daysBetween(today, session.date) <= PAUSE_AFTER_PAIN_DAYS);
  return { hipWorkouts, lightWorkouts: workoutsWith(sessions, isDeadlift).filter((session) => !hadPain(session)).length, recentPain, earnedLight: hipWorkouts >= HIP_WORKOUTS_NEEDED && !recentPain };
}

/** Keeps "only the light ones" up to date with the level and the logged workouts. */
export function withDeadliftScope(profile: Profile, sessions: WorkoutSession[], today: string): Profile {
  const lightOnly = profile.deadliftBy === "self" && belowAdvanced(profile) && deadliftProgress(sessions, today).lightWorkouts < LIGHT_WORKOUTS_NEEDED;
  return lightOnly === Boolean(profile.deadliftLightOnly) ? profile : { ...profile, deadliftLightOnly: lightOnly };
}

/** A careful first weight for someone new to a deadlift; people at Advanced or Pro know their own. */
export function deadliftStartWeight(exercise: Pick<ExerciseDefinition, "id" | "requiredEquipment">, profile: Profile, unit: "kg" | "lb"): string {
  const pick = (kg: string, lb: string) => (unit === "kg" ? `${kg} kg` : `${lb} lb`);
  if (exercise.id === "single_leg_rdl") return "Start without a weight.";
  if (!belowAdvanced(profile)) return "Start with a weight you could lift 15 times.";
  if (exercise.requiredEquipment?.includes("kettlebell")) return `Start with one kettlebell of ${pick("8–12", "18–26")}, or less.`;
  if (exercise.requiredEquipment?.includes("barbell")) return `Start with the empty bar (${pick("20", "45")}).`;
  return `Start with ${pick("5–8", "10–18")} in each hand, or less.`;
}

export type DeadliftStatus = "trainer" | "self" | "sign_in" | "ask_trainer" | "adults_only" | "level" | "earning" | "can_unlock";

export function deadliftStatus(profile: Profile, sessions: WorkoutSession[], options: { signedIn: boolean; trainerLinked: boolean; today: string }): DeadliftStatus {
  if (profile.deadliftEnabled) return profile.deadliftBy === "self" ? "self" : "trainer";
  if (!options.signedIn) return "sign_in";
  if (options.trainerLinked) return "ask_trainer";
  if (levelOf(profile) === "beginner") return "level";
  if (!isAdultOn(profile, options.today)) return "adults_only";
  return belowAdvanced(profile) && !deadliftProgress(sessions, options.today).earnedLight ? "earning" : "can_unlock";
}

/** Where someone stands with deadlifts, in words and in steps: the same answer in Settings, the exercise guide and Rozi. */
export function deadliftInfo(profile: Profile, allSessions: WorkoutSession[], options: { signedIn: boolean; trainerLinked: boolean; today: string }): { status: DeadliftStatus; text: string; steps: LevelRequirement[] } {
  const sessions = allSessions.filter((session) => !session.sampleData);
  const status = deadliftStatus(profile, sessions, options);
  const progress = deadliftProgress(sessions, options.today);
  const step = (label: string, done: number, needed: number): LevelRequirement => ({ label, done: Math.min(done, needed), needed, met: done >= needed });
  const text = {
    trainer: "Approved by your trainer.",
    self: profile.deadliftLightOnly ? "Dumbbell and kettlebell deadlifts are open for you. The other deadlifts open after more pain-free practice with those." : "Deadlifts are open for you. Your plan pauses them for 2 weeks after pain.",
    sign_in: "Deadlifts are locked. Sign in first: you can unlock them from Intermediate level, or a trainer can approve them.",
    ask_trainer: "Your trainer decides when deadlifts open for you.",
    level: "Deadlifts are locked for beginners. Hip thrusts and glute bridges get you ready, and light deadlifts can open at Intermediate level, or when a trainer approves them.",
    adults_only: "You need to be 18 or older to unlock deadlifts yourself. If you are, add your date of birth in Settings, under Your plan.",
    earning: "Light deadlifts open after more hip workouts, like hip thrusts or glute bridges, and 2 weeks without pain.",
    can_unlock: belowAdvanced(profile) ? `You did ${HIP_WORKOUTS_NEEDED} hip workouts, so you can unlock light dumbbell and kettlebell deadlifts.` : "If you already know how to deadlift, you can unlock deadlifts yourself.",
  }[status];
  if (status === "self") return { status, text, steps: profile.deadliftLightOnly ? [step("Pain-free deadlift workouts", progress.lightWorkouts, LIGHT_WORKOUTS_NEEDED)] : [] };
  if (!belowAdvanced(profile) || status === "trainer" || status === "ask_trainer" || status === "can_unlock") return { status, text, steps: [] };
  return { status, text, steps: [
    step("Hip workouts", progress.hipWorkouts, HIP_WORKOUTS_NEEDED),
    ...(levelOf(profile) === "beginner" ? levelProgress(profile, sessions, options.today).requirements : [step("Pain-free for 2 weeks", progress.recentPain ? 0 : 1, 1)]),
    ...(isAdultOn(profile, options.today) ? [] : [step("18 or older", 0, 1)]),
  ] };
}

/** The same in one line, for Rozi: why, and what is still left with its count. */
export function deadliftNextLine(info: ReturnType<typeof deadliftInfo>): string {
  const left = info.steps.filter((item) => !item.met).map((item) => (item.needed === 1 ? `${item.label}: not yet` : `${item.label}: ${item.done} of ${item.needed}`));
  return [info.text, left.length ? `Still to go: ${left.join(", ")}.` : "", info.status === "can_unlock" ? "The button is in Settings, under Safety rules." : ""].filter(Boolean).join(" ");
}

/**
 * How the plan treats deadlifts someone unlocked themselves: "paused" for two weeks after pain and on the first day
 * back from a six-week break, then "light" until one deadlift workout is done again. A trainer's approval is "normal".
 */
export function deadliftPace(profile: Profile, sessions: WorkoutSession[], date: string): "locked" | "paused" | "light" | "normal" {
  if (!profile.deadliftEnabled) return "locked";
  if (profile.deadliftBy !== "self") return "normal";
  const daysAgo = (day: string) => daysBetween(date, day);
  const before = sessions.filter((session) => !session.sampleData && session.date < date);
  const lastPain = before.filter(hadPain).map((session) => session.date).sort().at(-1);
  if (lastPain && daysAgo(lastPain) <= PAUSE_AFTER_PAIN_DAYS) return "paused";
  const done = before.filter((session) => session.status === "completed").map((session) => session.date).sort().at(-1);
  if (done && daysAgo(done) >= LONG_BREAK_DAYS) return "paused";
  const practised = workoutsWith(before, isDeadlift).some((session) => daysAgo(session.date) < LONG_BREAK_DAYS && (!lastPain || session.date > lastPain));
  return practised ? "normal" : "light";
}
