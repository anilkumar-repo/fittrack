"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const SEEN_KEY = "rozfit-opening-seen";
/** A little past the CSS animation's 1.6 s, so it has fully faded before it's removed. */
const DURATION_MS = 1700;

let decided: boolean | undefined;
/** Decided once per page load: play on the first open of this session, or whenever the URL asks (`?opening`). */
function decide(): boolean {
  if (decided !== undefined) return decided;
  decided = false;
  try {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return decided;
    const asked = new URLSearchParams(window.location.search).has("opening");
    if (!asked && window.sessionStorage.getItem(SEEN_KEY)) return decided;
    window.sessionStorage.setItem(SEEN_KEY, "1");
    decided = true;
  } catch { /* storage blocked: skip the opening rather than replay it on every page */ }
  return decided;
}
const noSubscribe = () => () => {};

/**
 * The opening (option H, approved 2026-12-02): two thin weight plates slide in at each side of "RozFit" (the z in
 * orange), a thin coral line fills under the name (option L1, 2026-12-02), then it fades into the app. 1.6 s, once per app open (per session), on top of whatever is loading
 * underneath. Skipped with reduced motion.
 * `/?opening` replays it, for checking.
 * It's in the server page, so it starts at the very first paint; the client then keeps or drops it.
 */
export function RoziOpening() {
  const play = useSyncExternalStore(noSubscribe, decide, () => true);
  const [done, setDone] = useState(false);
  // A timer, not animationend: the animation starts with the server page and can finish before React is listening.
  useEffect(() => {
    if (!play) return;
    const timer = window.setTimeout(() => setDone(true), DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [play]);

  if (!play || done) return null;
  return (
    <div className="rozi-opening" aria-hidden="true">
      <div className="ro-barbell">
        <i className="small" /><i />
        <strong>Ro<b>z</b>Fit</strong>
        <i className="right" /><i className="right small" />
      </div>
      <div className="ro-line"><i /></div>
    </div>
  );
}
