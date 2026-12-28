import { ageFrom } from "./body.ts";
import { levelOf } from "./levels.ts";
import type { Profile, WorkoutPlan } from "./types.ts";
import { readPregnant, savePregnant } from "./yoga.ts";

/**
 * Plans that fit age and health (2026-12-28). The health answers stay on this phone: they are never part of the saved
 * profile, never sent to the account, a trainer or Rozi AI. A saved plan does go to the account, so nothing in it may
 * say why it is gentle (`careKey` only says how it was built). Careful suggestions, not medical advice.
 */
export interface CareAnswers {
  /** Shared with Yoga's "I’m pregnant" switch. */
  pregnant?: boolean;
  condition?: boolean;
  /** "Did your doctor say exercise is okay?"; absent = not answered yet. */
  doctorOk?: boolean;
  /** Chosen by the person; absent = automatic (on for beginners aged 65 and over). */
  gentle?: boolean;
  /** The day the automatic gentle plan began, or was last kept: four weeks later the app asks about the normal plan. */
  gentleSince?: string;
}

export type CareMode = "normal" | "gentle" | "wait";
export interface Care { mode: CareMode; minor: boolean; pregnant: boolean; health: boolean; needsDoctorAnswer: boolean; automatic: boolean; key: string }

export const GENTLE_AGE = 65;
export const GENTLE_WEEKS = 4;
/** Fewest reps in a set for someone under 18: no very heavy sets. */
export const MINOR_MIN_REPS = 8;

/** How someone's plan is adjusted on `today`. Without the phone's answers (server, trainer) only age counts. */
export function careOf(profile: Pick<Profile, "birthYear" | "birthDate" | "experience" | "care">, today: string): Care {
  const answers = profile.care ?? {};
  const age = ageFrom(profile, today);
  const minor = age !== null && age < 18;
  const health = answers.pregnant === true || answers.condition === true;
  // Once it began it stays until the person is asked: levels go up by themselves.
  const automatic = !health && answers.gentle === undefined && age !== null && age >= GENTLE_AGE && (levelOf(profile) === "beginner" || Boolean(answers.gentleSince));
  const mode: CareMode = health ? (answers.doctorOk === false ? "wait" : "gentle") : automatic || answers.gentle ? "gentle" : "normal";
  const key = [minor ? "u18" : "", mode === "gentle" ? "gentle" : mode === "wait" ? "easy" : ""].filter(Boolean).join("+");
  return { mode, minor, health, automatic, pregnant: answers.pregnant === true, needsDoctorAnswer: health && answers.doctorOk === undefined, key };
}

/** Time to ask "Ready for the normal plan?" (only when the gentle plan came by itself, never with a health switch on). */
export function askNormalPlan(profile: Parameters<typeof careOf>[0], today: string): boolean {
  const since = profile.care?.gentleSince;
  return careOf(profile, today).automatic && Boolean(since) && Date.parse(today) - Date.parse(since!) >= GENTLE_WEEKS * 7 * 86_400_000;
}

/** A health switch turned on or off. The doctor question is asked again for something new, and forgotten with the last switch. */
export function healthChange(now: CareAnswers, patch: Pick<CareAnswers, "pregnant" | "condition">): CareAnswers {
  const next = { ...now, ...patch };
  const added = (patch.pregnant && !now.pregnant) || (patch.condition && !now.condition);
  return { ...patch, ...(added || !(next.pregnant || next.condition) ? { doctorOk: undefined } : {}) };
}

/** Moves done lying on the back or the tummy: left out in pregnancy. */
export const LYING_MOVES = new Set([
  "incline_db_fly", "incline_db_curl",
  "glute_bridge", "db_glute_bridge", "single_leg_glute_bridge", "heel_dig_bridge", "hip_thrust", "barbell_hip_thrust", "slider_leg_curl",
  "dead_bug", "crunch", "bicycle_crunch", "twisting_crunch", "reverse_crunch", "lying_leg_raise", "situp", "v_up",
  "dumbbell_bench", "barbell_bench", "close_grip_bench", "decline_bench_press", "decline_db_press", "db_floor_press",
  "dumbbell_fly", "cable_flat_fly", "skull_crusher", "db_skull_crusher",
  "prone_lat_pull", "prone_w_raise", "prone_y_raise", "chest_row", "hamstring_curl", "back_extension",
]);

/** A trainer set this exercise, so it stays as they set it. */
export function setByTrainer(plan: Pick<WorkoutPlan, "trainerRuleSettings">, exercise: { id: string; substitutedFor?: string }): boolean {
  return (plan.trainerRuleSettings?.exerciseTemplates ?? []).some((item) => item.exerciseId === exercise.id || item.exerciseId === exercise.substitutedFor);
}

/** Whether a saved plan was built for the answers the person has now. */
export function planMatchesCare(plan: WorkoutPlan, profile: Profile): boolean {
  const care = careOf(profile, plan.date);
  return (plan.careKey ?? "") === care.key && !(care.pregnant && plan.exercises.some((exercise) => LYING_MOVES.has(exercise.id) && !setByTrainer(plan, exercise)));
}

// ---------- Kept on this phone ----------

const KEY = "rozfit-care";
/** Whose answers they are: absent until someone signs in, so another account on this phone never gets them. */
type Saved = Omit<CareAnswers, "pregnant"> & { owner?: string };
/** Used only when the phone blocks storage: the answers then last until the app closes. */
let memory: { raw: string; pregnant: boolean } | null = null;
const listeners = new Set<() => void>();

function readRaw(): { raw: string; pregnant: boolean } {
  if (memory) return memory;
  try { return { raw: window.localStorage.getItem(KEY) ?? "", pregnant: readPregnant() }; } catch { return { raw: "", pregnant: false }; }
}

/** A plain text of everything stored: the same text means nothing changed. */
export function careSnapshot(): string {
  const { raw, pregnant } = readRaw();
  return raw || pregnant ? `${pregnant ? 1 : 0}${raw}` : "";
}

export function subscribeCare(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => { listeners.delete(listener); window.removeEventListener("storage", listener); };
}

/** The answers in a snapshot for this account (null = not signed in). Someone else's are never returned. */
export function careFromSnapshot(snapshot: string, account: string | null): CareAnswers {
  if (!snapshot) return {};
  let saved: Saved = {};
  try { saved = JSON.parse(snapshot.slice(1) || "{}") as Saved; } catch { /* unreadable: only the pregnancy switch counts */ }
  if (saved.owner && account && saved.owner !== account) return {};
  return {
    ...(snapshot[0] === "1" ? { pregnant: true } : {}),
    ...(saved.condition === true ? { condition: true } : {}),
    ...(typeof saved.doctorOk === "boolean" ? { doctorOk: saved.doctorOk } : {}),
    ...(typeof saved.gentle === "boolean" ? { gentle: saved.gentle } : {}),
    ...(typeof saved.gentleSince === "string" && /^\d{4}-\d{2}-\d{2}$/.test(saved.gentleSince) ? { gentleSince: saved.gentleSince } : {}),
  };
}

export function saveCare(patch: CareAnswers, account: string | null): void {
  const { pregnant = false, ...rest } = { ...careFromSnapshot(careSnapshot(), account), ...patch };
  let owner = account ?? undefined;
  if (!owner) try { owner = (JSON.parse(readRaw().raw || "{}") as Saved).owner; } catch { /* no owner */ }
  const raw = JSON.stringify({ ...rest, ...(owner ? { owner } : {}) } satisfies Saved);
  savePregnant(pregnant);
  try { window.localStorage.setItem(KEY, raw); memory = null; } catch { memory = { raw, pregnant }; }
  listeners.forEach((listener) => listener());
}

/** Signing out or deleting the account: the next person on this phone starts with nothing. */
export function clearCare(): void {
  memory = null;
  savePregnant(false);
  try { window.localStorage.removeItem(KEY); } catch { /* nothing saved */ }
  listeners.forEach((listener) => listener());
}
