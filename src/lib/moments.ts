import type { BestLift } from "./insights.ts";
import type { WorkoutSession } from "./types";

/** A finished workout that earns a full screen before the notebook (Phase 5, 2026-12-25). */
export type WorkoutMoment = { kind: "first" } | { kind: "record"; best: BestLift; others: string[] };

/** Records come almost every workout at first, so at most one full screen a week keeps it special. */
const RECORD_GAP_DAYS = 7;
const JUST_FINISHED_MS = 12 * 3_600_000;

/**
 * First workout beats a record, and only one shows. Opening an old workout on a new phone never celebrates it again:
 * it has to be today's, or logged late just now.
 */
export function workoutMoment({ session, sessions, bests, today, now, lastRecordShown }: {
  session: WorkoutSession; sessions: WorkoutSession[]; bests: BestLift[]; today: string; now: number;
  /** The date of the last full-screen record on this phone. */
  lastRecordShown: string | null;
}): WorkoutMoment | null {
  const fresh = session.date === today || (session.completedAt !== undefined && now - Date.parse(session.completedAt) < JUST_FINISHED_MS);
  if (!fresh || session.sampleData || !session.exerciseLogs.some((log) => log.sets.some((set) => set.completed))) return null;
  if (!sessions.some((item) => item.status === "completed" && !item.sampleData && item.date !== session.date)) return { kind: "first" };
  if (!bests.length) return null;
  if (lastRecordShown && Date.parse(today) - Date.parse(lastRecordShown) < RECORD_GAP_DAYS * 86_400_000) return null;
  return { kind: "record", best: bests[0], others: bests.slice(1).map((item) => item.name) };
}
