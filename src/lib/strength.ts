import type { ExercisePerformanceRecord } from "./progress.ts";

export type StrengthVerdict = "up" | "steady" | "down" | "early";

export interface StrengthAnswer {
  verdict: StrengthVerdict;
  /** What was compared: the heaviest load per workout, or the total amount done (reps, seconds, minutes, rounds). */
  measure: "load" | "amount";
  /** Workouts compared, and the first and last values. */
  workouts: number;
  from: number;
  to: number;
  since: string;
  /** Best value among the workouts compared. */
  best: number;
  /** How many of the latest workouts in a row had the same value. */
  same: number;
  /** The load held while the amount went up, when that is the progress. */
  heldLoadKg: number | null;
}

const MIN_WORKOUTS = 3;
const FLAT_WORKOUTS = 4;

/** The heaviest load on a completed set, or null without one. */
export function heaviestLoad(record: ExercisePerformanceRecord): number | null {
  const loads = record.sets.filter((set) => set.completed && typeof set.loadKg === "number" && set.loadKg > 0).map((set) => set.loadKg as number);
  return loads.length ? Math.max(...loads) : null;
}

/**
 * "Are you getting stronger?" for one exercise (Phase 4, 2026-12-25), from the same saved workouts the chart shows.
 * `stalled` is true when the exercise is under "Stalled lifts", so the two never disagree. Null when nothing was logged.
 */
export function strengthAnswer(records: ExercisePerformanceRecord[], stalled = false): StrengthAnswer | null {
  if (!records.length) return null;
  const loaded = records.filter((record) => heaviestLoad(record) !== null);
  const measure = loaded.length > 1 ? "load" : "amount";
  const used = measure === "load" ? loaded : records;
  const values = used.map((record) => measure === "load" ? heaviestLoad(record) as number : record.completedReps);
  const from = values[0];
  const to = values[values.length - 1];
  const best = Math.max(...values);
  let same = 1;
  while (same < values.length && values[values.length - 1 - same] === to) same += 1;
  const answer = (verdict: StrengthVerdict): StrengthAnswer => ({ verdict, measure, workouts: values.length, from, to, since: used[0].date, best, same, heldLoadKg: null });
  if (values.length < MIN_WORKOUTS) return answer("early");
  if (stalled) return answer(to < from ? "down" : "steady");
  // The same weight for a while: more reps with it is progress too.
  if (same >= FLAT_WORKOUTS || to === from) {
    const held = used.slice(-same);
    const firstAmount = held[0].completedReps;
    const lastAmount = held[held.length - 1].completedReps;
    if (measure === "load" && same >= MIN_WORKOUTS && lastAmount > firstAmount) return { ...answer("up"), measure: "amount", from: firstAmount, to: lastAmount, since: held[0].date, heldLoadKg: to };
    return answer("steady");
  }
  if (to < from) return answer("down");
  return answer(to >= best * 0.95 ? "up" : "steady");
}
