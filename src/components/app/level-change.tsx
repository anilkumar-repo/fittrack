"use client";

import { useBackClose } from "./use-back-close";
import { useScrollLock } from "./use-scroll-lock";
import { createPortal } from "react-dom";
import Link from "next/link";
import { LEVELS, levelTitle } from "@/lib/levels";
import type { ExperienceLevel } from "@/lib/types";
import { LevelUpMoment } from "./big-moment";
import { useFitTrack } from "./fit-track-provider";
import { Rozi } from "./rozi";

/** The four levels as steps, the current one lit. */
export function LevelSteps({ level }: { level: ExperienceLevel }) {
  const at = LEVELS.indexOf(level);
  return (
    <ol className="level-steps" aria-label={`Level: ${levelTitle(level)}`}>
      {LEVELS.map((item, index) => <li key={item} className={index < at ? "past" : index === at ? "now" : ""} aria-current={index === at ? "step" : undefined}><span />{levelTitle(item)}</li>)}
    </ol>
  );
}

/** Rozi tells the person their level changed by itself (up after steady training, down after a long break). */
export function LevelChangePopup({ blocked }: { blocked: boolean }) {
  const { levelChange, dismissLevelChange, celebrating } = useFitTrack();
  // One thing at a time: it waits for the finished workout's own celebration, and for the missed-day questions.
  const change = blocked || celebrating ? null : levelChange;
  const down = change?.direction === "down";
  useScrollLock(down);
  useBackClose(dismissLevelChange, down);
  if (!change || typeof document === "undefined") return null;
  if (!down) return <LevelUpMoment change={change} onDone={dismissLevelChange} />;
  return createPortal(
    <div className="celebrate-backdrop" role="dialog" aria-modal="true" aria-labelledby="level-title">
      <section className="celebrate-card level-card">
        <Rozi mood="comeback" size={150} eager className="celebrate-rozi" />
        <span className="level-kicker">Welcome back</span>
        <h2 id="level-title">You’re now {levelTitle(change.to)}</h2>
        <p>{change.reason}</p>
        <LevelSteps level={change.to} />
        <button type="button" className="button button-primary full-width" onClick={dismissLevelChange}>Okay</button>
        <Link className="text-button" href="/progress?view=overview&open=level" onClick={dismissLevelChange}>See what changed</Link>
      </section>
    </div>,
    document.body,
  );
}
