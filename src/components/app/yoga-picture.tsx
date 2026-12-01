"use client";

/* eslint-disable @next/next/no-img-element -- static pose pictures, sized by CSS like the rest of the yoga tab */
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { loopOrder } from "@/lib/mobility";
import { posePicture, yogaFrames, type YogaBody } from "@/lib/yoga";
import { prefersReducedMotion, subscribeReducedMotion } from "./move-loop";

const INTRO_MS = 1200;
const END_MS = 1100;
const MIDDLE_MS = 650;

/**
 * A yoga pose's picture (Phase 4, 2026-12-01). Poses with a moving loop show how to get into the pose:
 *   - "intro" (the player): frames 1 → 2 → 3 once while getting ready, then frame 3 stays for the whole hold, so the
 *     picture never jumps to the (differently framed) still;
 *   - "loop" (the pose sheet): 1 → 2 → 3 → 2 → 1, like the moving stretch pictures.
 * Paused holds the current frame. Reduced motion, a pose without frames, or a frame that fails to load shows the
 * still picture.
 */
export function YogaPicture({ poseId, body, alt, mode, paused = false }: { poseId: string; body: YogaBody; alt: string; mode: "intro" | "loop"; paused?: boolean }) {
  const frames = useMemo(() => yogaFrames(poseId, body), [poseId, body]);
  const order = useMemo(() => (mode === "loop" ? loopOrder(frames.length) : frames.map((_, index) => index)), [mode, frames]);
  const still = useSyncExternalStore(subscribeReducedMotion, prefersReducedMotion, () => false);
  // A frame that can't load (offline before it was ever seen) falls back to the still picture.
  const [failed, setFailed] = useState("");
  const [position, setPosition] = useState({ key: `${poseId}-${body}`, step: 0 });
  const step = position.key === `${poseId}-${body}` ? position.step : 0;
  const shown = order[mode === "loop" ? step % Math.max(1, order.length) : Math.min(step, order.length - 1)] ?? 0;

  useEffect(() => {
    if (frames.length < 2 || paused || still) return;
    if (mode === "intro" && step >= order.length - 1) return; // rests on the pose
    const atEnd = shown === 0 || shown === frames.length - 1;
    const wait = mode === "intro" ? INTRO_MS : atEnd ? END_MS : MIDDLE_MS;
    const timer = window.setTimeout(() => setPosition({ key: `${poseId}-${body}`, step: step + 1 }), wait);
    return () => window.clearTimeout(timer);
  }, [frames.length, paused, still, mode, step, order.length, shown, poseId, body]);

  if (frames.length < 2 || still || failed === `${poseId}-${body}`) return <img src={posePicture(poseId, body)} alt={alt} width={720} height={720} />;
  return (
    <span className="move-loop yoga-loop" role="img" aria-label={`${alt}, moving picture`}>
      {frames.map((src, index) => <img key={src} src={src} alt="" width={720} height={720} className={index === shown ? "" : "off"} onError={() => setFailed(`${poseId}-${body}`)} />)}
    </span>
  );
}

/** Loads a pose's frames ahead of time (the next pose in the player), so its first frame isn't blank. */
export function preloadYogaFrames(poseId: string, body: YogaBody): void {
  for (const src of yogaFrames(poseId, body)) { const image = new Image(); image.src = src; }
}
