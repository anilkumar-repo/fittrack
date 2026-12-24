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

/** Phone, above the dock: today's workout is running, or a past day still has to be finished. Tap to go back to it. */
export function RunningBar() {
  const { state, currentDate, figure } = useFitTrack();
  const session = unfinishedWorkout(state.sessions, currentDate);
  if (!session) return null;
  const past = session.date < currentDate;
  const { exerciseId, label } = runningSetLabel(session.exerciseLogs);
  const exercise = session.plan.exercises.find((item) => item.id === exerciseId) ?? session.plan.exercises[0];
  const still = exercise && exerciseVideo(exercise.id, figure)?.poster;
  return (
    <Link href={todayHref(session.date, currentDate)} className="dock-running">
      {/* eslint-disable-next-line @next/next/no-img-element -- small exercise still */}
      {still ? <img src={still} alt="" width={38} height={38} /> : exercise && <MuscleThumb exercise={exercise} />}
      <span className="dock-running-text"><strong>{past ? "Finish logging" : "Workout running"}</strong><span>{past ? `${shortDate(session.date)} · ${label}` : <>{label}<WorkoutTime date={currentDate} before=" · " /></>}</span></span>
      <i><Play aria-hidden="true" /></i>
    </Link>
  );
}
