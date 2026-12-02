"use client";

import { useEffect, useState } from "react";
import { elapsedLabel, workoutStartedAt } from "@/lib/session-notify";

/** How long this workout has been running ("12:40"), when it was started on this device; otherwise `fallback`. */
export function WorkoutTime({ date, before = "", after = "", fallback = null }: { date: string; before?: string; after?: string; fallback?: React.ReactNode }) {
  const [label, setLabel] = useState<string | null>(null);
  useEffect(() => {
    const update = () => setLabel(elapsedLabel(workoutStartedAt(date), Date.now()));
    const first = window.setTimeout(update, 0);
    const timer = window.setInterval(update, 1000);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, [date]);
  return label ? <>{before}<span className="workout-time" role="timer" aria-live="off" aria-label={`Workout time ${label}`}>{label}</span>{after}</> : fallback;
}
