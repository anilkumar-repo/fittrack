import { weekdayOf } from "./dates.ts";
import type { PastTrainingDays, Profile, WorkoutSession } from "./types";

/**
 * Which weekdays were training days on a date (2026-12-28). Changing your days starts from the day you change them, so
 * a past day is judged by the plan it had. The old days are remembered on this phone only: in the guest's saved profile,
 * or under KEY for an account.
 */
export type DayPlan = Pick<Profile, "trainingDays" | "trainingStartDate" | "pastTrainingDays">;

export function trainingDaysOn(profile: Pick<Profile, "trainingDays" | "pastTrainingDays">, date: string): number[] {
  return profile.pastTrainingDays?.find((entry) => date < entry.until)?.days ?? profile.trainingDays;
}

/** A day the plan has a workout on (from the start date onwards). */
export function isTrainingDay(profile: DayPlan, date: string): boolean {
  return date >= profile.trainingStartDate && trainingDaysOn(profile, date).includes(weekdayOf(date));
}

const same = (a: number[], b: number[]) => [...a].sort().join() === [...b].sort().join();

/** The remembered days after a change from `before` to `after` made `today`. Several changes in one day count as one. */
export function rememberDays(past: PastTrainingDays[] = [], before: number[], after: number[], today: string): PastTrainingDays[] {
  if (same(before, after)) return past;
  const last = past.at(-1);
  if (last?.until === today) return same(last.days, after) ? past.slice(0, -1) : past;
  return [...past, { until: today, days: before }];
}

/** The profile after a change, with the old days remembered when the change was to the training days. */
export function withPastDays(before: Profile, after: Profile, today: string): Profile {
  return same(before.trainingDays, after.trainingDays) ? after : { ...after, pastTrainingDays: rememberDays(before.pastTrainingDays, before.trainingDays, after.trainingDays, today) };
}

const KEY = "rozfit-training-days";
interface AccountDays { owner: string; days: number[]; past: PastTrainingDays[] }

export function saveAccountDays(profile: Profile): void {
  const record: AccountDays = { owner: profile.id, days: profile.trainingDays, past: profile.pastTrainingDays ?? [] };
  try { window.localStorage.setItem(KEY, JSON.stringify(record)); } catch { /* storage blocked: the current days apply */ }
}

export function clearAccountDays(): void {
  try { window.localStorage.removeItem(KEY); } catch { /* nothing saved */ }
}

/**
 * The remembered days for an account that just loaded. A change made elsewhere (another phone, a trainer, Train together)
 * counts from today, when this phone sees it. A guest's own past comes along when their plan became the account's.
 */
export function accountPastDays(profile: Profile, today: string, guest?: Profile): PastTrainingDays[] {
  try {
    const record = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as AccountDays | null;
    if (record?.owner === profile.id && Array.isArray(record.days) && Array.isArray(record.past)) return rememberDays(record.past, record.days, profile.trainingDays, today);
  } catch { /* unreadable: start again from the current days */ }
  return guest && same(guest.trainingDays, profile.trainingDays) ? guest.pastTrainingDays ?? [] : [];
}

/** Dates that count as done: finished workouts, and finished yoga for someone who only does yoga. */
export function doneDates(profile: Pick<Profile, "trainingStyle">, sessions: WorkoutSession[], yogaDates: string[] = []): Set<string> {
  const workouts = sessions.filter((session) => session.status === "completed").map((session) => session.date);
  return new Set(profile.trainingStyle === "yoga" ? [...workouts, ...yogaDates] : workouts);
}
