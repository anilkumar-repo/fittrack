"use client";

import Link from "next/link";
import { Play } from "lucide-react";
import { exerciseVideo } from "@/lib/exercise-media";
import { runningSetLabel } from "@/lib/session-notify";
import { shortDate, todayHref } from "@/lib/dates";
import { unfinishedWorkout } from "@/lib/missed-days";
import { useFitTrack } from "./fit-track-provider";
import { MuscleThumb } from "./muscle-thumb";
import { WorkoutTime } from "./workout-time";

/** The workout that is running today, or a past day that still has to be finished; null without one. */
export function useRunningWorkout() {
  const { state, currentDate, figure } = useFitTrack();
  const session = unfinishedWorkout(state.sessions, currentDate);
  if (!session) return null;
  const { exerciseId, label } = runningSetLabel(session.exerciseLogs);
  const exercise = session.plan.exercises.find((item) => item.id === exerciseId) ?? session.plan.exercises[0];
  const logs = session.exerciseLogs.filter((log) => log.status !== "skipped");
  const total = logs.reduce((sum, log) => sum + Math.max(log.plannedSets, log.sets.length), 0);
  const done = logs.reduce((sum, log) => sum + log.sets.filter((set) => set.completed).length, 0);
  return {
    date: session.date, today: currentDate, past: session.date < currentDate, href: todayHref(session.date, currentDate), label, exercise,
    still: exercise && exerciseVideo(exercise.id, figure)?.poster,
    share: total ? done / total : 0,
  };
}
export type RunningWorkout = NonNullable<ReturnType<typeof useRunningWorkout>>;

function RunningPicture({ running }: { running: RunningWorkout }) {
  // eslint-disable-next-line @next/next/no-img-element -- small exercise still
  return running.still ? <img src={running.still} alt="" width={38} height={38} /> : running.exercise && <MuscleThumb exercise={running.exercise} loading="eager" />;
}

/**
 * Phone: the way back to a running workout. For today's workout it shows once the menu is folded, in one row with it
 * (Phase 4, 2026-12-25; with the menu open the Workouts tab is live instead). A past day to finish also shows above
 * the open menu, so the Workouts tab stays a normal tab on those days.
 */
export function RunningBar({ running }: { running: RunningWorkout }) {
  return (
    <Link href={running.href} className={`dock-running ${running.past ? "past" : ""}`}>
      <RunningPicture running={running} />
      <span className="dock-running-text"><strong>{running.past ? "Finish logging" : "Workout running"}</strong><span>{running.past ? `${shortDate(running.date)} · ${running.label}` : <>{running.label}<WorkoutTime date={running.today} before=" · " /></>}</span></span>
      <i><Play aria-hidden="true" /></i>
    </Link>
  );
}

/** The Workouts tab while today's workout runs: the move in a ring that fills with the sets done, and the time. */
export function LiveTab({ running, on, icon }: { running: RunningWorkout; on: boolean; icon: React.ReactNode }) {
  return (
    <Link href={running.href} className={`dock-live ${on ? "active" : ""}`} aria-label={`Workout running, ${running.label}. Go back to it`}>
      <span className="nav-icon" aria-hidden="true">
        <span className="dock-ring" style={{ "--fill": `${Math.round(running.share * 100)}%` } as React.CSSProperties}><RunningPicture running={running} /></span>
        {icon}
      </span>
      <small><WorkoutTime date={running.today} fallback="Running" /></small>
    </Link>
  );
}
