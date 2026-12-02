"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { haptic } from "@/lib/haptics";
import { WriteTitle } from "@/components/ui/write-title";

/** Rozi's five poses: listens, sorts, builds, polishes, ready (scripts/build-plan-rozi.mjs). */
const POSES = ["1-listen", "2-sort", "3-build", "4-polish", "5-ready"].map((name) => `/rozi/plan/v1/${name}.webp`);
const STEP_MS = 1000;
const CONFETTI = Array.from({ length: 22 }, (_, i) => {
  const angle = (i / 22) * Math.PI * 2;
  const far = 100 + (i % 5) * 16;
  return { "--x": `${Math.round(Math.cos(angle) * far)}px`, "--y": `${Math.round(Math.sin(angle) * far + 30)}px`, "--turn": `${i * 50}deg` } as React.CSSProperties;
});

/** Fetches the pictures a little before the scene, so no pose pops in late. */
export function preloadPlanRozi() {
  for (const src of POSES) new window.Image().src = src;
}

/** "Rozi is building your plan": four of the person's own answers go in one by one, the ring closes, then `onDone`. */
export function PlanBuilding({ answers, onDone }: { answers: string[]; onDone: () => void }) {
  const [added, setAdded] = useState(0);
  const ready = added > answers.length;
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (ready) { onDone(); return; }
      setAdded(added + 1);
      haptic(added === answers.length ? "strong" : "tick");
    }, ready ? 1700 : STEP_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one timer per step; onDone is new on every render
  }, [added]);
  const percent = Math.min(100, Math.round((added / answers.length) * 100));
  const pose = ready ? POSES.length - 1 : Math.min(added, POSES.length - 2);
  return (
    <main className="onb">
      <section className="onb-frame onb-ask plan-building" aria-labelledby="onb-title">
        <WriteTitle key={String(ready)}>{ready ? "Your plan is ready" : "Rozi is building your plan"}</WriteTitle>
        <p className="onb-lead">From your answers</p>
        <ul>{answers.map((text, index) => <li key={text} className={index < added ? "ok" : ""}><i aria-hidden="true">{index < added && <Check />}</i>{text}</li>)}</ul>
        <div className="plan-stage" role="progressbar" aria-label="Building your plan" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
          <svg viewBox="0 0 240 240" aria-hidden="true"><circle cx="120" cy="120" r="112" /><circle pathLength={1} cx="120" cy="120" r="112" style={{ strokeDashoffset: 1 - percent / 100 }} /></svg>
          {/* eslint-disable-next-line @next/next/no-img-element -- preloaded by exact address, cross-faded in place */}
          {POSES.map((src, index) => <img key={src} src={src} alt="" className={index === pose ? "on" : ""} />)}
          {added > 0 && !ready && <span key={added} className="plan-fly" aria-hidden="true">{answers[added - 1]}</span>}
          {ready && CONFETTI.map((style, index) => <i key={index} className="plan-confetti" style={style} aria-hidden="true" />)}
          <b role="status">{ready ? "Ready" : `${percent}%`}</b>
        </div>
      </section>
    </main>
  );
}
