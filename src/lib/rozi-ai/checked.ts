// ---------- "Checked your workout history": what Rozi really read for an answer ----------

import type { RoziIntent } from "../rozi-chat.ts";

/** One check while Rozi works: it started, gave data, or failed (a failed one is taken away again). */
export interface CheckEvent { label: string; state: "start" | "done" | "failed" }

/** Tools that read the person's data, in words. Proposals and made-up-on-request plans are not checks. */
const TOOL_CHECKS: Record<string, string> = {
  get_workout_for_day: "your planned workout", get_next_workout: "your next workout", get_workout_history: "your workout history",
  get_progress: "your progress", get_recovery: "your muscle recovery", get_streak: "your streak", get_weekly_report: "your week",
  get_body_stats: "your body stats", get_exercise_info: "the exercise library", get_mobility_suggestion: "the stretch routines",
  get_yoga_suggestion: "the yoga flows", get_achievements: "your badges", get_coach_review: "your coach review",
  get_my_profile: "your training setup", get_goal_progress: "your goal progress", suggest_exercise_swap: "your workout and equipment",
};

/** The same, for answers worked out on the phone (rozi-chat-screen.tsx reads exactly this data for each one). */
const PHONE_CHECKS: Partial<Record<RoziIntent, string>> = {
  TODAY_WORKOUT: "your planned workout", NEXT_WORKOUT: "your training days", LAST_WORKOUT: "your workout history", WEEKLY_WORKOUT_COUNT: "your workout history",
  STREAK_STATUS: "your streak", PROGRESS_CHECK: "your progress", WEEKLY_REPORT: "your week", MUSCLE_RECOVERY: "your muscle recovery",
  BODY_GOAL_PROGRESS: "your body stats", PLAN_WORKOUT: "your equipment and level", SWAP_EXERCISE: "your workout and equipment",
};

/** Labels for the tools that ran and gave an answer, each once. */
export function checkedLabels(tools: string[]): string[] {
  return [...new Set(tools.map((name) => TOOL_CHECKS[name]).filter((label): label is string => Boolean(label)))];
}

export function phoneChecked(intent: RoziIntent): string[] {
  const label = PHONE_CHECKS[intent];
  return label ? [label] : [];
}
