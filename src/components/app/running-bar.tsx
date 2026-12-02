"use client";

import Link from "next/link";
import { Play } from "lucide-react";
import { exerciseVideo } from "@/lib/exercise-media";
import { runningSetLabel } from "@/lib/session-notify";
import { sessionForDate, useFitTrack } from "./fit-track-provider";
import { MuscleThumb } from "./muscle-thumb";
import { WorkoutTime } from "./workout-time";

/** Phone, above the dock: today's workout is running. Tap to go back to it (phase 3, 2026-12-02). */
export function RunningBar() {
  const { state, currentDate, figure } = useFitTrack();
  const session = sessionForDate(state, currentDate);
  if (session?.status !== "in_progress") return null;
  const { exerciseId, label } = runningSetLabel(session.exerciseLogs);
  const exercise = session.plan.exercises.find((item) => item.id === exerciseId) ?? session.plan.exercises[0];
  const still = exercise && exerciseVideo(exercise.id, figure)?.poster;
  return (
    <Link href="/today" className="dock-running">
      {/* eslint-disable-next-line @next/next/no-img-element -- small exercise still */}
      {still ? <img src={still} alt="" width={38} height={38} /> : exercise && <MuscleThumb exercise={exercise} />}
      <span className="dock-running-text"><strong>Workout running</strong><span>{label}<WorkoutTime date={currentDate} before=" · " /></span></span>
      <i><Play aria-hidden="true" /></i>
    </Link>
  );
}
