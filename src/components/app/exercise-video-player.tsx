"use client";

import { useState } from "react";

/** The exercise's animated video, looping silently. With reduced motion it waits for a tap. */
export function ExerciseVideoPlayer({ video, name, onError, className = "guide-anim" }: { video: { src: string; poster: string }; name: string; onError: () => void; className?: string }) {
  const [still] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  return (
    <div className={className}>
      <video src={video.src} poster={video.poster} muted loop playsInline autoPlay={!still} controls={still} preload={still ? "none" : "auto"}
        aria-label={`${name}: animated demonstration`} onError={onError} />
    </div>
  );
}
