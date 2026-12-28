"use client";

import { useBackClose } from "./use-back-close";
import { useCallback, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { ArrowRight, ChevronDown, X } from "lucide-react";
import { formatCountdown } from "@/lib/logging";
import { haptic } from "@/lib/haptics";

interface RestTimerProps {
  /** When the rest ends, in milliseconds since the epoch. */
  endsAt: number;
  /** Full rest length in seconds, for the ring. */
  totalSeconds: number;
  exerciseName: string;
  /** Adds (or with a negative number, removes) seconds. */
  onAdjust: (seconds: number) => void;
  onDismiss: () => void;
  /** What comes after the rest. With it, the full size is a page of its own (live workout) instead of the bar. */
  next?: { title: string; name?: string; picture?: React.ReactNode };
  /** False for a moment after "Finish set" turned into "Skip rest" under the finger. */
  tapOk?: () => boolean;
}

const SIZE_KEY = "rozfit-rest-size";

/**
 * Rest between sets: a bar that sits just above the dock — nothing to drag. Full size shows the time with a ring,
 * the exercise, and −10 s / +10 s / Skip; tap the time (or the arrow) to shrink it to a small pill, and tap the pill
 * to bring it back. The size is remembered on this device. It only advises; logging is never blocked. A haptic tick
 * on every button, and a stronger one when the rest is over.
 * In the live workout (`next`) the full size is a page: a big ring, what comes next and one large Skip rest button.
 */
export function RestTimer({ endsAt, totalSeconds, exerciseName, onAdjust, onDismiss, next, tapOk = () => true }: RestTimerProps) {
  const [now, setNow] = useState(() => Date.now());
  // Read at once (the timer only appears after a tap), so someone who chose small never sees the full size flash by.
  const [small, setSmall] = useState(() => { try { return window.localStorage.getItem(SIZE_KEY) === "small"; } catch { return false; } });
  // Leaving plays a short slide-down-and-fade before the timer is removed, instead of vanishing in one frame.
  const [leaving, setLeaving] = useState(false);
  const leave = useCallback(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { onDismiss(); return; }
    setLeaving(true);
    window.setTimeout(onDismiss, 280);
  }, [onDismiss]);

  const remaining = (endsAt - now) / 1000;
  const finished = remaining <= 0;
  // The rest page ends on a full green ring; the small bar on an empty one, as before.
  const share = finished && next && !small ? 1 : Math.max(0, Math.min(1, remaining / Math.max(1, totalSeconds)));
  const r = 44;
  const length = 2 * Math.PI * r;

  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(tick);
  }, []);

  useEffect(() => {
    if (!finished) return;
    haptic("strong");
    const close = window.setTimeout(leave, 8000);
    return () => window.clearTimeout(close);
  }, [finished, leave]);

  // Growing and shrinking move smoothly (2026-12-01): the bar morphs into the pill and back where the browser can
  // animate between two layouts (View Transitions), and gets a short scale-and-fade elsewhere.
  const inWorkout = Boolean(next);
  const [morph, setMorph] = useState<"" | "grow" | "shrink">("");
  function resize(next: boolean) {
    haptic();
    try { window.localStorage.setItem(SIZE_KEY, next ? "small" : "full"); } catch { /* remembered for this visit */ }
    // Live workout: the page and the pill share no shape to morph, and iPhone drew the pill off-centre while it tried.
    if (inWorkout) { setSmall(next); return; }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const doc = document as Document & { startViewTransition?: (update: () => void) => unknown };
    if (!reduced && doc.startViewTransition) { doc.startViewTransition(() => flushSync(() => setSmall(next))); return; }
    setSmall(next);
    if (!reduced) { setMorph(next ? "shrink" : "grow"); window.setTimeout(() => setMorph(""), 320); }
  }
  // The full rest page covers the workout, so Back makes it small instead of leaving the workout.
  useBackClose(() => resize(true), inWorkout && !small && !leaving);
  // The small timer takes room at the bottom: keep the open set clear of the main button above it
  // (a frame later, once the page has its new height).
  useEffect(() => {
    if (!small || !inWorkout) return;
    const frame = requestAnimationFrame(() => document.querySelector(".set-panel")?.scrollIntoView({ block: "nearest" }));
    return () => cancelAnimationFrame(frame);
  }, [small, inWorkout]);
  const press = (action: () => void) => () => { haptic(); action(); };

  const time = finished ? "Go!" : formatCountdown(remaining);
  const ring = (
    <span className="rest-bar-ring" aria-hidden="true">
      <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r={r} className="rest-ring-track" /><circle cx="50" cy="50" r={r} className="rest-ring-value" strokeDasharray={`${share * length} ${length}`} transform="rotate(-90 50 50)" /></svg>
    </span>
  );
  const label = finished ? "Rest finished" : `Rest, ${formatCountdown(remaining)} left`;

  if (small) {
    return (
      <div className={`rest-bar small ${finished ? "finished" : ""} ${leaving ? "rest-out" : ""} ${morph ? `morph-${morph}` : ""}`} role="timer" aria-live="off" aria-label={label}>
        <button type="button" className="rest-bar-main" onClick={() => resize(false)} aria-label={`${label}. Show the rest controls`}>{ring}<strong>{time}</strong></button>
        <button type="button" className="rest-bar-skip" onClick={press(leave)} aria-label={finished ? "Close" : "Skip rest"}><X aria-hidden="true" /></button>
      </div>
    );
  }
  if (next) {
    return (
      <section className={`rest-full ${finished ? "finished" : ""} ${leaving ? "rest-out" : ""}`} aria-label="Rest">
        <div className="rest-full-ring" role="timer" aria-live="off" aria-label={label}>
          {ring}
          <span><small>{finished ? "Rest is over" : "Rest"}</small><strong>{time}</strong></span>
        </div>
        <div className="rest-full-adjust">
          <button type="button" onClick={press(() => onAdjust(-10))} disabled={remaining <= 10} aria-label="10 seconds less">−10 s</button>
          <button type="button" onClick={press(() => onAdjust(10))} disabled={finished} aria-label="10 seconds more">+10 s</button>
        </div>
        <div className="rest-full-next">{next.picture}<div><small>Up next</small><strong>{next.title}</strong>{next.name && <small>{next.name}</small>}</div></div>
        <button type="button" className="rest-full-small" onClick={() => resize(true)}>Make it small <ChevronDown aria-hidden="true" /></button>
        <button type="button" className="button button-primary live-next" onClick={() => { if (tapOk()) press(leave)(); }}><span>{finished ? "I’m ready" : "Skip rest"}</span><i aria-hidden="true"><ArrowRight /></i></button>
      </section>
    );
  }
  return (
    <div className={`rest-bar ${finished ? "finished" : ""} ${leaving ? "rest-out" : ""} ${morph ? `morph-${morph}` : ""}`} role="timer" aria-live="off" aria-label={label}>
      <button type="button" className="rest-bar-main" onClick={() => resize(true)} aria-label={`${label}. Make the timer smaller`}>
        {ring}
        <span className="rest-bar-text"><strong>{time}</strong><small>{finished ? "Start your next set" : exerciseName}</small></span>
        <ChevronDown aria-hidden="true" className="rest-bar-shrink" />
      </button>
      <div className="rest-bar-actions">
        {!finished && <button type="button" onClick={press(() => onAdjust(-10))} disabled={remaining <= 10} aria-label="10 seconds less">−10</button>}
        {!finished && <button type="button" onClick={press(() => onAdjust(10))} aria-label="10 seconds more">+10</button>}
        <button type="button" className="rest-bar-skip" onClick={press(leave)}>{finished ? "Close" : "Skip"}</button>
      </div>
    </div>
  );
}
