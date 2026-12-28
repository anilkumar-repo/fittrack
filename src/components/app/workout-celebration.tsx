"use client";

import { useBackClose } from "./use-back-close";
import { useScrollLock } from "./use-scroll-lock";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";
import { Check, Flame } from "lucide-react";
import { workoutRecap } from "@/lib/insights";
import { workoutMoment, type WorkoutMoment } from "@/lib/moments";
import { buildStreakTimeline, weekStrip } from "@/lib/streak";
import type { RoziMood } from "@/lib/rozi";
import type { WorkoutSession } from "@/lib/types";
import { FirstWorkoutMoment, RecordMoment } from "./big-moment";
import { useFitTrack } from "./fit-track-provider";
import { WeekCheck } from "./streak-day";

const SEEN_PREFIX = "rozfit-celebrated-";
/** The date of the last full-screen record on this phone (at most one a week, src/lib/moments.ts). */
const RECORD_KEY = "rozfit-record-moment";
const WEEKDAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

/**
 * Pops up once after a workout is finished: Rozi, the streak counting up, this week's checks and the
 * workout's numbers. A workout that repairs a broken streak gets its own message.
 */
// roziMood stays in the props for callers; the notebook design always shows the pointing Rozi.
export function WorkoutCelebration({ session, setsDone }: { session: WorkoutSession; setsDone: number; roziMood: RoziMood }) {
  const { state, recordedSessions, yogaDays, currentDate, accountLoading, setCelebrating, weightUnit } = useFitTrack();
  const key = `${SEEN_PREFIX}${session.date}`;
  // First a full-screen moment when there is one, then the notebook. Decided once, when it opens.
  const [stage, setStage] = useState<WorkoutMoment | "notebook" | "closed" | null>(null);
  const open = stage === "notebook";
  useScrollLock(open);
  function close() {
    try { window.localStorage.setItem(key, "1"); } catch { /* may show again next time */ }
    setStage("closed");
  }
  useBackClose(close, open);
  const [shown, setShown] = useState(0);
  const timeline = useMemo(() => buildStreakTimeline(state.profile, recordedSessions, session.date, yogaDays), [state.profile, recordedSessions, session.date, yogaDays]);
  const recap = useMemo(() => workoutRecap(recordedSessions, session.date, state.profile, weightUnit), [recordedSessions, session.date, state.profile, weightUnit]);
  const recapItems = recap ? [...recap.records, ...recap.compared.filter((item) => item.change === "up").map((item) => item.text)].slice(0, 3) : [];
  const streak = timeline.current;
  const repaired = timeline.repairedOn.includes(session.date);

  useEffect(() => {
    let seen = true;
    try { seen = window.localStorage.getItem(key) === "1"; } catch { /* show it */ seen = false; }
    if (seen || stage === "closed") return;
    setCelebrating(true);
    // A signed-in phone waits for the account's workouts, or an old hand would get a "first workout".
    const timer = stage || accountLoading ? 0 : window.setTimeout(() => {
      let lastRecordShown: string | null = null;
      try { lastRecordShown = window.localStorage.getItem(RECORD_KEY); } catch { /* storage blocked: it may show again */ }
      setStage(workoutMoment({ session, sessions: recordedSessions, bests: recap?.bests ?? [], today: currentDate, now: Date.now(), lastRecordShown }) ?? "notebook");
    }, 400);
    return () => { window.clearTimeout(timer); setCelebrating(false); };
  }, [key, stage, accountLoading, session, recordedSessions, recap, currentDate, setCelebrating]);

  // Count the streak up from where it was, so the new workout visibly adds one.
  useEffect(() => {
    if (!open) return;
    const from = Math.max(0, streak - 1);
    let value = from;
    const tick = window.setInterval(() => {
      value += 1;
      setShown(Math.min(value, streak));
      if (value >= streak) window.clearInterval(tick);
    }, 450);
    const start = window.setTimeout(() => setShown(from), 0);
    return () => { window.clearInterval(tick); window.clearTimeout(start); };
  }, [open, streak]);

  const moves = session.exerciseLogs.filter((log) => log.status === "completed" || log.status === "partial").length;
  if (!stage || stage === "closed" || typeof document === "undefined") return null;
  if (stage !== "notebook") {
    if (stage.kind === "first") return <FirstWorkoutMoment moves={moves} sets={setsDone} onDone={() => setStage("notebook")} />;
    return <RecordMoment best={stage.best} others={stage.others} onDone={() => {
      try { window.localStorage.setItem(RECORD_KEY, currentDate); } catch { /* may show again sooner */ }
      setStage("notebook");
    }} />;
  }
  const title = repaired ? "Streak repaired!" : streak <= 1 ? "A streak is born!" : streak % 10 === 0 ? "What a milestone!" : "Another one done!";
  const line = repaired
    ? `Your streak is back. ${timeline.repairsLeft} ${timeline.repairsLeft === 1 ? "repair" : "repairs"} left.`
    : streak <= 1 ? "Show up again on your next training day to help it grow." : "Rozi is proud of you. Keep it going!";
  const minutes = session.plan.actualMinutes;
  const week = weekStrip(timeline, session.date);
  const records = recap?.records.length ?? 0;
  const checks = ["Workout done", ...(records ? [`New best on ${records} ${records === 1 ? "lift" : "lifts"}`] : []), repaired ? "Streak saved" : streak <= 1 ? "Streak started" : "Streak kept going"];

  return createPortal(
    <div className="celebrate-backdrop" role="dialog" aria-modal="true" aria-labelledby="celebrate-title">
      <section className="celebrate-card notebook">
        <span className="nb-rings" aria-hidden="true">{Array.from({ length: 8 }, (_, index) => <i key={index} />)}</span>
        <div className="nb-page">
          <div className="nb-top">
            <Image src="/rozi/point.webp" width={120} height={120} alt="" loading="eager" className="nb-rozi" />
            <div className="nb-count" aria-live="polite">
              <svg viewBox="0 0 200 110" aria-hidden="true"><ellipse cx="100" cy="55" rx="94" ry="48" pathLength="100" /></svg>
              <span>{shown} {shown === 1 ? "workout" : "workouts"}<br />in a row! <Flame aria-hidden="true" /></span>
            </div>
          </div>
          <h2 id="celebrate-title">{title}</h2>
          <p>{line}</p>
          <div className="nb-row">
            <ul className="nb-checks">{checks.map((item) => <li key={item}><Check aria-hidden="true" />{item}</li>)}</ul>
            <div className="nb-sticky"><strong>{timeline.repairsLeft}</strong>{timeline.repairsLeft === 1 ? "repair" : "repairs"}<br />left</div>
          </div>
        </div>
        <div className="celebrate-week" aria-label="This week">
          {week.map((day, index) => <span key={day.date} className="celebrate-day"><small className={day.date === session.date ? "on" : ""}>{WEEKDAY_LETTERS[index]}</small><WeekCheck status={day.status} today={day.date === session.date} /></span>)}
        </div>
        <dl className="celebrate-stats">
          <div><dd>{moves}</dd><dt>{moves === 1 ? "move" : "moves"}</dt></div>
          <div><dd>{setsDone}</dd><dt>{setsDone === 1 ? "set" : "sets"}</dt></div>
          {minutes && <div><dd>{minutes}</dd><dt>{minutes === 1 ? "minute" : "minutes"}</dt></div>}
        </dl>
        {recap && <div className="celebrate-recap">
          <strong>{recap.headline}</strong>
          {recapItems.length > 0 && <ul className="celebrate-recap-list">{recapItems.map((item) => <li key={item}>{item}</li>)}</ul>}
          {recap.plateaus[0] && <p className="celebrate-recap-note">{recap.plateaus[0].advice}</p>}
        </div>}
        <button type="button" className="button button-primary full-width" onClick={close}>Continue</button>
        <Link className="text-button" href="/streak" onClick={close}>See my streak calendar</Link>
      </section>
    </div>,
    document.body,
  );
}
