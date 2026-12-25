"use client";

import Image from "next/image";
import { haptic } from "@/lib/haptics";
import { EFFORT_LABELS, effortMood, ENERGY_LABELS, energyMood, roziMotion, roziPicture, type RoziMood } from "@/lib/rozi";

/**
 * Rozi, the RozFit mascot, in one of its moods. Pictures 72 px and up move a little to match the mood
 * (wave, yawn, sleep, cheer, think, pop or float; see `roziMotion`); small avatars stay still.
 * Motion is switched off for people who ask their phone for reduced motion (globals.css).
 */
export function Rozi({ mood, size = 120, className = "", priority = false, eager = false, motion }: { mood: RoziMood; size?: number; className?: string; priority?: boolean; eager?: boolean; motion?: boolean }) {
  const moves = motion ?? size >= 72;
  // Off-screen pictures load as they scroll into view; above-the-fold ones use `priority`.
  return <Image src={roziPicture(mood)} width={size} height={size} alt="" priority={priority} loading={priority ? undefined : eager ? "eager" : "lazy"} className={`rozi ${className}`} sizes={`${size}px`} data-motion={moves ? roziMotion(mood) : undefined} />;
}

/**
 * Rozi on Home, a finished workout and the chat's first screen (Phase 5): breathes slowly, and a tap makes a small hop.
 * Only play, so it stays a decorative picture for screen readers.
 */
export function LivingRozi({ picture, size, className = "" }: { picture: string; size: number; className?: string }) {
  function hop(event: React.MouseEvent<HTMLImageElement>) {
    haptic();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    event.currentTarget.animate([
      { scale: "1 1", translate: "0 0" }, { scale: "1.08 .92", translate: "0 2px", offset: 0.2 }, { scale: ".96 1.05", translate: "0 -14px", offset: 0.5 },
      { scale: "1.05 .95", translate: "0 0", offset: 0.8 }, { scale: "1 1", translate: "0 0" },
    ], { duration: 520, easing: "ease-out" });
  }
  return <Image src={picture} width={size} height={size} alt="" priority className={`rozi living-rozi ${className}`} sizes={`${size}px`} data-motion="breathe" onClick={hop} />;
}

/** A question answered by dragging: Rozi's face follows. With no `value` yet nothing is chosen, and any tap counts. */
function RoziSlider({ heading, name, value, max, start, mood, labels, low, high, onChange }: { heading: React.ReactNode; name: string; value: number | undefined; max: number; start: number; mood: (value: number) => RoziMood; labels: (value: number) => string; low: string; high: string; onChange: (value: number) => void }) {
  const at = value ?? start;
  return (
    <div className={`rozi-energy ${value === undefined ? "unset" : ""}`}>
      {heading}
      <div className="rozi-energy-face">
        {/* Every face is loaded up front so dragging never waits for a picture. */}
        {[1, 2, 3, 4, 5].map((level) => <Rozi key={level} mood={energyMood(level)} size={150} eager motion={false} className={energyMood(level) === mood(at) ? "shown" : "hidden"} />)}
      </div>
      <strong className="rozi-energy-label" aria-live="polite">{value === undefined ? "Slide to answer" : labels(value)}</strong>
      {/* A tap where the thumb already rests changes nothing, so an unanswered slider also takes the click itself. */}
      <input type="range" min={1} max={max} step={1} value={at} onChange={(event) => onChange(Number(event.target.value))} onClick={(event) => { if (value === undefined) onChange(Number(event.currentTarget.value)); }}
        aria-label={name} aria-valuetext={value === undefined ? "Not answered" : labels(value)} className="rozi-energy-range" style={{ "--fill": value === undefined ? "0%" : `${((value - 1) / (max - 1)) * 100}%` } as React.CSSProperties} />
      <div className="scale-ends"><span>{low}</span><span>{high}</span></div>
    </div>
  );
}

/** The check-in energy question. */
export function RoziEnergy({ heading, value, onChange }: { heading: React.ReactNode; value: number; onChange: (value: number) => void }) {
  return <RoziSlider heading={heading} name="Energy" value={value} max={5} start={3} mood={energyMood} labels={(level) => ENERGY_LABELS[level - 1]} low="Drained" high="Great" onChange={onChange} />;
}

/** The effort question after a workout, 1 to 10. It starts empty: the coach never reads an answer nobody gave. */
export function RoziEffort({ value, onChange }: { value: number | undefined; onChange: (value: number) => void }) {
  return <RoziSlider heading={<span className="scale-label">How hard was it?</span>} name="Overall effort" value={value} max={10} start={5} mood={effortMood} labels={(effort) => `${effort} · ${EFFORT_LABELS[effort - 1]}`} low="Easy" high="Maximal" onChange={onChange} />;
}
