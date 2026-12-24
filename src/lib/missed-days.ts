import { shiftDate, weekdayOf } from "./dates.ts";
import { PAUSE_REASONS, REPAIR_WINDOW_DAYS } from "./streak.ts";
import { createExerciseLog } from "./workout-tracking.ts";
import type { MissedReason, MissedReasonEntry, Profile, WorkoutPlan, WorkoutSession } from "./types";

export const MISSED_REASONS: Array<{ id: MissedReason; label: string }> = [
  { id: "busy", label: "Busy with work or family" },
  { id: "unwell", label: "Felt unwell" },
  { id: "tired", label: "Too tired / low energy" },
  { id: "sore", label: "Sore or in pain" },
  { id: "travel", label: "Travelling" },
  { id: "forgot", label: "Forgot to train" },
  { id: "other", label: "Something else" },
];

export function missedReasonLabel(reason: MissedReason): string {
  return MISSED_REASONS.find((item) => item.id === reason)?.label ?? "Something else";
}

/** How far back the app asks about missed days. Older gaps are treated as a fresh start, not questioned. */
export const MISSED_DAY_LOOKBACK = 7;

/**
 * Planned training days before today, within the last week, with no workout logged and no reason given.
 * Oldest first. Today never counts: there is still time to train.
 */
/** A training day with a finished yoga flow (`yogaDays`) isn't "missed": the person did something. */
export function unexplainedMissedDays(profile: Pick<Profile, "trainingDays" | "trainingStartDate">, sessions: WorkoutSession[], today: string, yogaDays: string[] = []): string[] {
  const handled = new Set([...sessions.filter((session) => !session.sampleData && session.status !== "planned").map((session) => session.date), ...yogaDays]);
  const days: string[] = [];
  for (let back = MISSED_DAY_LOOKBACK; back >= 1; back--) {
    const date = shiftDate(today, -back);
    if (date < profile.trainingStartDate) continue;
    if (!profile.trainingDays.includes(weekdayOf(date))) continue;
    if (!handled.has(date)) days.push(date);
  }
  return days;
}

export function validateMissedReason(entry: MissedReasonEntry): string[] {
  const errors: string[] = [];
  if (!MISSED_REASONS.some((item) => item.id === entry.reason)) errors.push("Choose a reason.");
  if (entry.note.length > 300) errors.push("Keep the note under 300 characters.");
  if (entry.reason === "other" && entry.note.trim().length < 3) errors.push("Tell us a little about what happened.");
  return errors;
}

/** The session saved for a missed day: skipped, with the reason and the plan that was due. */
export function missedDaySession(date: string, plan: WorkoutPlan, entry: MissedReasonEntry, existingId = ""): WorkoutSession {
  return { id: existingId || `missed-${date}`, date, status: "skipped", plan, exerciseLogs: [], missedReason: { reason: entry.reason, note: entry.note.trim() } };
}

/**
 * "I did it, forgot to log": the day is opened for logging, with nothing ticked. Only sets the person enters count, so
 * weights and reps are never made up. Discarding it makes the day planned again, and the app asks once more.
 */
export function lateLogSession(date: string, plan: WorkoutPlan, id: string): WorkoutSession {
  return {
    id, date, status: "in_progress", plan,
    checkIn: { energy: 3, soreness: 1, pain: false, recovery: 3, discomfort: "", note: "" },
    exerciseLogs: plan.exercises.map((exercise) => createExerciseLog(exercise.id, exercise.sets, exercise.reps)),
  };
}

/** A day saved as skipped in the last week can still be logged ("I did this, log it"), as far back as the app asks. */
export function canLogLate(session: WorkoutSession | undefined, today: string): session is WorkoutSession {
  return session?.status === "skipped" && !session.sampleData && session.date < today && session.date >= shiftDate(today, -MISSED_DAY_LOOKBACK);
}

/** The workout to go back to: today's, or else the newest one from the last week that was started but never finished. */
export function unfinishedWorkout(sessions: WorkoutSession[], today: string): WorkoutSession | undefined {
  return sessions
    .filter((session) => session.status === "in_progress" && !session.sampleData && session.date <= today && session.date >= shiftDate(today, -MISSED_DAY_LOOKBACK))
    .sort((a, b) => b.date.localeCompare(a.date))[0];
}

/** What skipping a training day does to the streak, in one sentence (same rules as streak.ts). */
export function skipStreakNote(reason: MissedReason): string {
  return PAUSE_REASONS.has(reason) ? "Your streak is paused, not broken." : `It counts as a missed day: a workout in the next ${REPAIR_WINDOW_DAYS} days wins your streak back.`;
}

/** Missed days with reasons, newest first, for the Progress screen and the trainer. */
export function missedDayHistory(sessions: WorkoutSession[]): Array<{ date: string; entry: MissedReasonEntry }> {
  return sessions
    .filter((session) => session.status === "skipped" && session.missedReason)
    .map((session) => ({ date: session.date, entry: session.missedReason as MissedReasonEntry }))
    .sort((a, b) => b.date.localeCompare(a.date));
}
