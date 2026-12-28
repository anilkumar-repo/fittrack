import type { Profile, WorkoutSession } from "./types.ts";
import { weekdayOf } from "./dates.ts";
import { trainingDaysOn } from "./training-days.ts";

export interface WeekDay {
  mark: "done" | "planned" | "missed" | "rest";
  /** The icon to show; none on rest days. */
  activity: "workout" | "yoga" | null;
  /** 2 when a workout and yoga were both done that day. */
  count: number;
  description: string;
}

/** One day of Home's "This week" (2026-12-28): what was done, or what was planned, that day. */
export function weekDay(profile: Pick<Profile, "trainingDays" | "pastTrainingDays" | "trainingStyle" | "yogaDays">, status: WorkoutSession["status"] | undefined, yogaDone: boolean, date: string, today: string): WeekDay {
  const weekday = weekdayOf(date);
  const training = trainingDaysOn(profile, date).includes(weekday);
  const yogaOnly = profile.trainingStyle === "yoga"; // their training days are their yoga days
  const workoutDone = status === "completed";
  if (workoutDone || yogaDone) {
    const what = workoutDone && yogaDone ? "workout and yoga" : workoutDone ? "workout" : "yoga";
    return { mark: "done", activity: workoutDone ? "workout" : "yoga", count: Number(workoutDone) + Number(yogaDone), description: `${what} completed` };
  }
  const workout = training && !yogaOnly;
  const yoga = yogaOnly ? training : profile.trainingStyle === "both" && (profile.yogaDays ?? []).includes(weekday);
  if (!workout && !yoga) return { mark: "rest", activity: null, count: 0, description: "rest day" };
  const past = date < today;
  const plan = workout && yoga ? "training and yoga day" : workout ? "training day" : "yoga day";
  return { mark: past ? "missed" : "planned", activity: workout ? "workout" : "yoga", count: 0, description: past ? `${plan}, nothing recorded` : plan };
}
