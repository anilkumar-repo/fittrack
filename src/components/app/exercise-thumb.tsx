"use client";

import { exerciseVideo } from "@/lib/exercise-media";
import { regionsForExercises, type BodyRegion } from "@/lib/figure";
import type { ExerciseDefinition } from "@/lib/types";
import { useFitTrack } from "./fit-track-provider";
import { MuscleThumb } from "./muscle-thumb";

/** Muscles low on the body: the round corner picture slides up to show them. */
const LOW = new Set<BodyRegion>(["hips", "thighs", "hamstrings", "calves"]);

/**
 * The picture in exercise lists (Phase 4, 2026-12-25): the move itself, with the muscle it works in a small round corner
 * picture. Moves without a picture keep the body picture.
 */
export function ExerciseThumb({ exercise }: { exercise: Pick<ExerciseDefinition, "id" | "movementPattern"> }) {
  const { figure } = useFitTrack();
  const still = exerciseVideo(exercise.id, figure)?.poster;
  if (!still) return <span className="exercise-thumb"><MuscleThumb exercise={exercise} /></span>;
  const region = regionsForExercises([exercise])[0];
  return (
    <span className="exercise-thumb has-still">
      {/* eslint-disable-next-line @next/next/no-img-element -- small exercise still, already sized */}
      <img className="exercise-still" src={still} alt="" width={64} height={64} loading="lazy" decoding="async" />
      {region && <span className={`thumb-corner ${LOW.has(region) ? "low" : ""}`}><MuscleThumb exercise={exercise} sizes="30px" /></span>}
    </span>
  );
}
