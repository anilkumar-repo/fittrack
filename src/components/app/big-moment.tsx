"use client";

import { useBackClose } from "./use-back-close";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { haptic } from "@/lib/haptics";
import type { BestLift } from "@/lib/insights";
import { LEVELS, levelTitle, type LevelChange } from "@/lib/levels";
import { kgToDisplay } from "@/lib/logging";
import { roziPicture } from "@/lib/rozi";
import { useFitTrack } from "./fit-track-provider";
import { Medal } from "./medal";
import { useScrollLock } from "./use-scroll-lock";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Confetti pieces thrown in a circle; the same every time, so server and phone agree. */
const BITS = Array.from({ length: 26 }, (_, i) => {
  const angle = i * 2.4;
  const reach = 130 + (i * 47) % 120;
  return { "--x": `${Math.round(Math.cos(angle) * reach)}px`, "--y": `${Math.round(Math.sin(angle) * reach + 70)}px`, "--r": `${(i * 67) % 360}deg` } as CSSProperties;
});

/** One of the three big moments, full screen (the owner's pick 1B, 2026-12-25). `beat` is when it lands: confetti and vibration. */
function BigMoment({ kind, kicker, title, text, beat, button, onDone, link, children }: {
  kind: "medal" | "record" | "level"; kicker: string; title: string; text?: ReactNode; beat: number; button: string; onDone: () => void; link?: ReactNode; children: ReactNode;
}) {
  useScrollLock();
  useBackClose(onDone);
  useEffect(() => {
    const timer = window.setTimeout(() => haptic(kind), calm() ? 0 : beat);
    return () => window.clearTimeout(timer);
  }, [kind, beat]);
  return createPortal(
    <div className={`moment moment-${kind}`} role="dialog" aria-modal="true" aria-labelledby="moment-title" style={{ "--beat": `${beat}ms` } as CSSProperties}>
      <div className="moment-rays" aria-hidden="true" />
      <div className="moment-page">
        <span className="moment-kick">{kicker}</span>
        {children}
        <h2 id="moment-title">{title}</h2>
        {text && <p>{text}</p>}
        <div className="moment-foot">
          <button type="button" className="button button-primary full-width" onClick={onDone}>{button}</button>
          {link}
        </div>
      </div>
      <div className="moment-bits" aria-hidden="true">{BITS.map((style, index) => <i key={index} style={style} />)}</div>
    </div>,
    document.body,
  );
}

const count = (value: number, word: string) => `${value} ${word}${value === 1 ? "" : "s"}`;

export function FirstWorkoutMoment({ moves, sets, onDone }: { moves: number; sets: number; onDone: () => void }) {
  return (
    <BigMoment kind="medal" kicker="First medal" title="Your first workout is done" text={<>{count(moves, "move")} and {count(sets, "set")}.<br />This medal is yours to keep.</>} beat={1100} button="Continue" onDone={onDone}>
      <div className="moment-stage">
        <Image src="/rozi/point.webp" width={236} height={236} alt="" loading="eager" className="moment-rozi" />
        <Medal id="first-workout" earned />
      </div>
    </BigMoment>
  );
}

/** Counts from the old weight to the new one in half steps, after a short wait. */
function useWeightCount(from: number, to: number): number {
  const [shown, setShown] = useState(from);
  useEffect(() => {
    const started = Date.now() + 500;
    const timer = window.setInterval(() => {
      const t = calm() ? 1 : Math.max(0, (Date.now() - started) / 900);
      setShown(t >= 1 ? to : Math.round((from + (to - from) * t) * 2) / 2);
      if (t >= 1) window.clearInterval(timer);
    }, 30);
    return () => window.clearInterval(timer);
  }, [from, to]);
  return shown;
}

export function RecordMoment({ best, others, onDone }: { best: BestLift; others: string[]; onDone: () => void }) {
  const { weightUnit } = useFitTrack();
  const before = kgToDisplay(best.beforeKg, weightUnit);
  const now = kgToDisplay(best.nowKg, weightUnit);
  const shown = useWeightCount(before, now);
  // From the two numbers on screen, so they always add up in pounds too.
  const more = Math.round((now - before) * 100) / 100;
  const also = others.length > 2 ? `${others.slice(0, 2).join(", ")} and ${others.length - 2} more` : others.join(" and ");
  return (
    <BigMoment kind="record" kicker="New best" title="Your heaviest yet" text={also && `Also a new best: ${also}`} beat={1400} button="Continue" onDone={onDone}>
      <div className="moment-lift">{best.name}</div>
      <div className={`moment-num ${String(now).length > 4 ? "long" : ""}`}><span className="sr-only">{now} {weightUnit}</span><span aria-hidden="true">{shown}<small>{weightUnit}</small></span></div>
      <div className="moment-was">Before: {before} {weightUnit} <b>+{more} {weightUnit}</b></div>
      <Image src={roziPicture("personal-record")} width={270} height={270} alt="" loading="eager" className="moment-rozi" />
    </BigMoment>
  );
}

const STAIR = { step: 90.6, half: 41, heights: [58, 104, 150, 196], rozi: 176, width: 354 };
/** Where Rozi's picture sits when standing on a step (kept inside the stage on the first and last one). */
const standing = (index: number) => ({
  x: Math.min(STAIR.width - STAIR.rozi + 28, Math.max(-14, index * STAIR.step + STAIR.half - STAIR.rozi / 2)),
  y: STAIR.heights[index] - 8,
});

export function LevelUpMoment({ change, onDone }: { change: LevelChange; onDone: () => void }) {
  const to = LEVELS.indexOf(change.to);
  const rozi = useRef<HTMLImageElement>(null);
  const end = standing(to);
  useEffect(() => {
    if (calm()) return;
    const at = (x: number, y: number) => ({ transform: `translate(${x - standing(to).x}px, ${standing(to).y - y}px)` });
    const frames = [at(standing(0).x, standing(0).y)];
    for (let i = 0; i < to; i += 1) {
      const a = standing(i), b = standing(i + 1);
      frames.push(at((a.x + b.x) / 2, (a.y + b.y) / 2 + 34), at(b.x, b.y));
    }
    const climb = rozi.current?.animate(frames, { delay: 500, duration: to * 450, fill: "backwards", easing: "linear" });
    return () => climb?.cancel();
  }, [to]);
  return (
    <BigMoment kind="level" kicker="Level up!" title={`You’re now ${levelTitle(change.to)}`} text={change.reason} beat={500 + to * 450} button="Let’s go" onDone={onDone}
      link={<Link href="/progress?view=overview&open=level" onClick={onDone}>See what changed</Link>}>
      <div className="moment-stair">
        <ol aria-label={`Level: ${levelTitle(change.to)}`}>
          {LEVELS.map((level, index) => <li key={level} className={index <= to ? "on" : ""} aria-current={index === to ? "step" : undefined}
            style={{ left: index * STAIR.step, height: STAIR.heights[index], "--t": `${400 + index * 400}ms` } as CSSProperties}><span>{levelTitle(level)}</span></li>)}
        </ol>
        <Image ref={rozi} src={roziPicture("trophy")} width={STAIR.rozi} height={STAIR.rozi} alt="" loading="eager" style={{ left: end.x, bottom: end.y }} />
      </div>
    </BigMoment>
  );
}
