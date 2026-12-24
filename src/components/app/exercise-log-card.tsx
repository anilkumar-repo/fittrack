"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { ArrowLeft, Check, Play, Plus, Square } from "lucide-react";
import { haptic } from "@/lib/haptics";
import { exerciseVideo, getDemoVideoLink } from "@/lib/exercise-media";
import { shortDate } from "@/lib/dates";
import { DEADLIFT_CHECKLIST, deadliftPace, deadliftStartWeight } from "@/lib/deadlifts";
import { isDeadliftVariation } from "@/lib/exercise-library";
import { setKind, setLabels, SET_KINDS } from "@/lib/pro-tracking";
import { PlatesSheet } from "./plates-sheet";
import { ExerciseMenu, type ExerciseMenuItem } from "./exercise-menu";
import { ExerciseVideoPlayer } from "./exercise-video-player";
import { useFitTrack } from "./fit-track-provider";
import { MuscleThumb } from "./muscle-thumb";
import { describeLastPerformance, displayToKg, formatWeight, kgToDisplay, lastLoadKg, type LastPerformance, type WeightUnit } from "@/lib/logging";
import type { ExerciseDefinition, ExerciseLog } from "@/lib/types";
import { setEntryProblem, statusForSets } from "@/lib/workout-tracking";
import { formatAmount, trackingOf, UNIT_HEADING, UNIT_WORD, usesLoad } from "@/lib/tracking";

interface ExerciseLogCardProps {
  exercise: ExerciseDefinition;
  index: number;
  /** How many exercises the workout has ("Exercise 2 of 7"). */
  count?: number;
  log: ExerciseLog;
  /** Name of the template exercise this one replaced, if any. */
  substitutedForName?: string;
  last: LastPerformance | null;
  unit: WeightUnit;
  onUpdate: (updater: (log: ExerciseLog) => ExerciseLog) => void;
  onAddSet: () => void;
  onOpenGuide: () => void;
  /** Called when a set is ticked done, so the rest timer can start. */
  onSetCompleted: () => void;
  /** Opens "Swap exercise" (shown until a set of this exercise is done). */
  onSwap?: () => void;
  /** The big picture header, for the one exercise on screen during a workout. */
  hero?: boolean;
  /** Workout-wide choices added to the "..." menu (rest timer, show all). */
  extraItems?: ExerciseMenuItem[];
}

type SetLog = ExerciseLog["sets"][number];

/** One exercise in the workout logger: what to do, what happened last time, and the sets to tick off. */
const STATUS_WORDS: Record<ExerciseLog["status"], string> = { not_started: "Not started", partial: "In progress", completed: "Done", skipped: "Skipped" };
type CardTab = "sets" | "notes";

export function ExerciseLogCard({ exercise, index, count, log, substitutedForName, last, unit, onUpdate, onAddSet, onOpenGuide, onSetCompleted, onSwap, hero = false, extraItems = [] }: ExerciseLogCardProps) {
  // Sets are the card; everything else is in the "..." menu (phase 2, 2026-12-02; it replaced the Sets / How to / Swap tabs).
  const [tab, setTab] = useState<CardTab>("sets");
  const { figure, state, currentDate } = useFitTrack();
  const deadlift = isDeadliftVariation(exercise) && log.status !== "completed" && log.status !== "skipped";
  const video = getDemoVideoLink(exercise);
  const anim = hero ? exerciseVideo(exercise.id, figure) : null;
  const [failedAnim, setFailedAnim] = useState<string | null>(null);
  const showAnim = Boolean(anim) && failedAnim !== anim?.src;
  const canSwap = Boolean(onSwap) && !log.sets.some((set) => set.completed);
  const skipped = log.status === "skipped";
  const hintLoad = lastLoadKg(last);
  const labels = setLabels(log.sets);
  const [menu, setMenu] = useState<number | null>(null);
  const [plates, setPlates] = useState(false);
  // Holds log seconds, cardio logs minutes (and km when it tracks distance); only reps and holds take a weight (R5).
  const tracking = trackingOf(exercise);
  const counted = tracking.unit;
  // Holds (planks) get a stopwatch in the weight column instead: the owner asked for it on 2026-12-09.
  const timed = counted === "seconds";
  const showLoad = usesLoad(tracking) && !timed;
  const showDistance = !showLoad && tracking.distance === true;

  function updateSet(setIndex: number, change: (set: SetLog, current: ExerciseLog) => SetLog) {
    onUpdate((current) => ({ ...current, sets: current.sets.map((item, i) => i === setIndex ? change(item, current) : item) }));
  }

  const toggleSkip = () => onUpdate((current) => ({ ...current, status: current.status === "skipped" ? statusForSets(current.sets) : "skipped", sets: current.status === "skipped" ? current.sets : current.sets.map((set) => ({ ...set, completed: false })) }));
  const more = <ExerciseMenu name={exercise.name} items={[
    { label: "How to do it", onSelect: onOpenGuide },
    ...(onSwap ? [{ label: "Swap exercise", note: canSwap ? undefined : "Only before the first set", disabled: !canSwap, onSelect: onSwap }] : []),
    ...(counted === "reps" ? [{ label: "Plates and warm-up", disabled: skipped, onSelect: () => { setTab("sets"); setPlates(true); } }] : []),
    { label: "Notes and tips", onSelect: () => setTab("notes") },
    ...extraItems,
    { label: skipped ? "Undo skip" : "Skip exercise", danger: !skipped, onSelect: () => { setTab("sets"); toggleSkip(); } },
  ]} />;
  const title = <>
    <span className="exercise-kicker">Exercise {index + 1}{count ? ` of ${count}` : ""} · <b className={`exercise-status-word ${log.status}`}>{STATUS_WORDS[log.status]}</b></span>
    <button type="button" className="plain-link" onClick={onOpenGuide}>{exercise.name}</button>
    <small>{exercise.equipment} · {log.plannedSets} {log.plannedSets === 1 ? "set" : "sets"} × {formatAmount(log.plannedReps, counted)}</small>
    {substitutedForName && <small>Substituted for {substitutedForName}</small>}
  </>;

  return (
    <div className={`${hero ? "exercise-live" : "exercise-log-card"} ${log.status === "completed" ? "logged" : ""}`}>
      {hero ? <>
        {/* Live workout (phase 2, 2026-12-02): the exercise's video on top (or its muscle picture), ▶ for the full video,
            and "..." for everything else. Tap the picture for the guide. */}
        <div className={`exercise-hero ${showAnim ? "" : "no-video"}`}>
          {showAnim && anim ? <ExerciseVideoPlayer key={anim.src} video={anim} name={exercise.name} className="exercise-hero-video" onError={() => setFailedAnim(anim.src)} />
            : <MuscleThumb exercise={exercise} sizes="200px" />}
          <button type="button" className="exercise-hero-open" onClick={onOpenGuide} aria-label={`Open the guide for ${exercise.name}`} />
          <a className="exercise-hero-play" href={video.url} target="_blank" rel="noopener noreferrer" aria-label={`Watch a video of ${exercise.name}`}><Play aria-hidden="true" /></a>
          {more}
        </div>
        <div className="live-title">
          <button type="button" className="plain-link" onClick={onOpenGuide}>{exercise.name}</button>
          <small>{exercise.targetMuscles?.join(" · ") || exercise.equipment}{skipped ? " · Skipped" : ""}</small>
          {substitutedForName && <small>Instead of {substitutedForName}</small>}
          {!last && <small>First time: start light and comfortable</small>}
        </div>
      </> : <div className="exercise-log-head">
        <span className="exercise-thumb-wrap">
          <button type="button" className="exercise-thumb-button" onClick={onOpenGuide} aria-label={`Open the guide for ${exercise.name}`}><MuscleThumb exercise={exercise} /></button>
          <a className="exercise-thumb-play" href={video.url} target="_blank" rel="noopener noreferrer" aria-label={`Watch a video of ${exercise.name}`}><Play aria-hidden="true" /></a>
        </span>
        <div className="exercise-title">{title}</div>
        {more}
      </div>}
      <div className={hero ? "live-panel" : "exercise-card-body"}>
      {tab === "notes" && <button type="button" className="text-button exercise-back" onClick={() => setTab("sets")}><ArrowLeft aria-hidden="true" /> Back to sets</button>}

      {tab === "sets" && <>
      {!hero && <p className="last-time">{last
        ? <><strong>Last time</strong> ({shortDate(last.date)}): {describeLastPerformance(last, unit, counted)}</>
        : <><strong>First time.</strong> Start light and comfortable.</>}</p>}

      {deadlift && <details className="deadlift-note" open={!last}>
        <summary>Before you lift</summary>
        {deadliftPace(state.profile, state.sessions, currentDate) === "paused" && <p><strong>Leave deadlifts out today.</strong> You logged pain in the last 2 weeks, or you’re back from a long break. Swap or skip this one.</p>}
        {!last && <p>{deadliftStartWeight(exercise, state.profile, unit)} Add a little only when every rep felt good.</p>}
        <ul>{DEADLIFT_CHECKLIST.map((line) => <li key={line}>{line}</li>)}</ul>
      </details>}

      <div className="pro-sets" role="table" aria-label={`${exercise.name} sets`}>
        <div className="pro-set-head" role="row"><span role="columnheader">Set</span><span role="columnheader">{hero ? "Last time" : "Previous"}</span><span role="columnheader">{showLoad ? unit : showDistance ? "km" : timed ? "Timer" : ""}</span><span role="columnheader">{UNIT_HEADING[counted]}</span><span role="columnheader" aria-label="Done">{hero ? "Done" : <Check aria-hidden="true" />}</span></div>
        {log.sets.map((set, setIndex) => {
          const kind = setKind(set);
          const previous = last?.sets[setIndex] ?? null;
          const planned = set.plannedReps ?? log.plannedReps;
          // A typo (-5 kg, 2500 kg) is flagged as it is typed and can't be ticked, instead of failing the whole save later.
          const problem = setEntryProblem(set);
          return (
            <div key={setIndex} className={`pro-set ${set.completed ? "done" : ""} kind-${kind}`} role="row">
              <span className="pro-set-cell">
                <button type="button" className="pro-set-label" aria-haspopup="menu" aria-expanded={menu === setIndex} disabled={skipped}
                  aria-label={`Set ${labels[setIndex]}, ${SET_KINDS.find((item) => item.id === kind)?.label}. Change set type`} onClick={() => setMenu(menu === setIndex ? null : setIndex)}>{labels[setIndex]}</button>
                {menu === setIndex && <span className="pro-kind-menu" role="menu">
                  {SET_KINDS.map((item) => <button key={item.id} type="button" role="menuitemradio" aria-checked={kind === item.id} className={`kind-${item.id}`} onClick={() => { updateSet(setIndex, (current) => { const { kind: _old, ...rest } = current; void _old; return item.id === "normal" ? rest : { ...rest, kind: item.id }; }); setMenu(null); }}>
                    <b>{item.id === "normal" ? "1" : item.letter}</b><span><strong>{item.label}</strong><small>{item.note}</small></span>
                  </button>)}
                  {log.sets.length > 1 && <button type="button" role="menuitem" className="pro-kind-remove" onClick={() => { onUpdate((current) => ({ ...current, sets: current.sets.filter((_, i) => i !== setIndex) })); setMenu(null); }}><b>×</b><span><strong>Remove this set</strong></span></button>}
                </span>}
              </span>
              <button type="button" className="pro-prev" disabled={!previous || skipped} aria-label={previous ? `Use last time: ${previous.reps} ${UNIT_WORD[counted]}${previous.loadKg ? ` at ${formatWeight(previous.loadKg, unit)}` : ""}${previous.distanceKm ? `, ${previous.distanceKm} km` : ""}` : "No previous set"}
                onClick={() => previous && updateSet(setIndex, (item) => ({ ...item, actualReps: previous.reps, loadKg: showLoad ? previous.loadKg : item.loadKg, ...(showDistance ? { distanceKm: previous.distanceKm ?? null } : {}) }))}>
                {previous ? `${previous.loadKg && showLoad ? `${kgToDisplay(previous.loadKg, unit)} × ` : ""}${showDistance && previous.distanceKm ? `${previous.distanceKm} km · ` : ""}${previous.reps}` : "—"}
              </button>
              {showLoad ? <input aria-label={`${exercise.name} set ${labels[setIndex]} weight in ${unit === "lb" ? "pounds" : "kilograms"}`} type="number" inputMode="decimal" min="0" max={unit === "lb" ? 4400 : 2000} step="0.5"
                placeholder={previous?.loadKg ? String(kgToDisplay(previous.loadKg, unit)) : hintLoad === null ? "—" : String(kgToDisplay(hintLoad, unit))} value={set.loadKg === null ? "" : kgToDisplay(set.loadKg, unit)} disabled={skipped} aria-invalid={problem?.startsWith("weight") || undefined}
                onChange={(event) => updateSet(setIndex, (item) => ({ ...item, loadKg: event.target.value === "" ? null : displayToKg(Number(event.target.value), unit) }))} />
                : showDistance ? <input aria-label={`${exercise.name} set ${labels[setIndex]} distance in kilometres`} type="number" inputMode="decimal" min="0" max="1000" step="0.1"
                  placeholder={previous?.distanceKm ? String(previous.distanceKm) : "km"} value={set.distanceKm ?? ""} disabled={skipped}
                  onChange={(event) => updateSet(setIndex, (item) => ({ ...item, distanceKm: event.target.value === "" ? null : Math.round(Number(event.target.value) * 100) / 100 }))} />
                  : timed ? <SetStopwatch target={set.actualReps ?? planned ?? null} disabled={skipped} label={`${exercise.name} set ${labels[setIndex]}`}
                    onDone={(seconds) => { updateSet(setIndex, (item) => ({ ...item, actualReps: seconds, completed: true })); onSetCompleted(); }} />
                  : <span className="pro-set-empty" aria-hidden="true">—</span>}
              <input aria-label={`${exercise.name} set ${labels[setIndex]} ${UNIT_WORD[counted]}`} type="number" inputMode="numeric" min="1" max="1000" placeholder={planned ? String(planned) : "—"} value={set.actualReps ?? ""} disabled={skipped} aria-invalid={problem?.startsWith("reps") || undefined}
                onChange={(event) => updateSet(setIndex, (item) => ({ ...item, actualReps: event.target.value === "" ? null : Number(event.target.value), completed: event.target.value === "" ? false : item.completed }))} />
              <button type="button" className="pro-tick" aria-pressed={set.completed} disabled={skipped} aria-label={`Mark ${exercise.name} set ${labels[setIndex]} ${set.completed ? "not done" : "done"}`}
                onClick={() => {
                  const checked = !set.completed;
                  if (checked && problem) return;
                  // Ticking an empty row takes the numbers shown in grey (planned reps, last weight).
                  const fallbackLoad = previous?.loadKg ?? hintLoad;
                  updateSet(setIndex, (item, current) => ({ ...item, completed: checked,
                    actualReps: checked ? item.actualReps ?? item.plannedReps ?? current.plannedReps : item.actualReps,
                    loadKg: checked && showLoad && item.loadKg === null && kind !== "warmup" ? fallbackLoad : item.loadKg }));
                  if (checked) onSetCompleted();
                }}><Check aria-hidden="true" /></button>
              {problem && <p className="pro-set-problem" role="alert">Set {labels[setIndex]}: {problem}</p>}
            </div>
          );
        })}
      </div>
      <div className="pro-set-actions">
        <button type="button" className="add-set pro-action" disabled={skipped} onClick={onAddSet}><Plus aria-hidden="true" /> Add set</button>
      </div>
      {plates && <PlatesSheet exerciseName={exercise.name} barbell={/barbell|smith/i.test(`${exercise.equipment} ${exercise.name}`)} unit={unit}
        workKg={log.sets.find((item) => setKind(item) !== "warmup" && item.loadKg)?.loadKg ?? hintLoad}
        onConfirm={(kg, warmUps) => onUpdate((current) => ({
          ...current,
          sets: [
            ...warmUps.map((item) => ({ plannedReps: item.reps, actualReps: null, loadKg: item.loadKg, completed: false, extra: true, kind: "warmup" as const })),
            // Unfinished warm-ups are replaced by the new ones; working sets not done yet get the working weight.
            ...current.sets.filter((item) => !(warmUps.length && setKind(item) === "warmup" && !item.completed))
              .map((item) => (setKind(item) !== "warmup" && !item.completed ? { ...item, loadKg: kg } : item)),
          ],
        }))}
        onClose={() => setPlates(false)} />}

      </>}

      {tab === "notes" && <div className="exercise-tab-panel">
        <button type="button" className="exercise-visual" onClick={onOpenGuide} aria-label={`Open the guide for ${exercise.name}`}><span className="exercise-visual-thumb"><MuscleThumb exercise={exercise} /></span><span className="exercise-visual-text"><strong>Step-by-step guide</strong><small>{exercise.targetMuscles.join(" · ")}</small></span></button>
        {/* Load and rep advice only fits rep sets; timed moves (planks, cardio) skip it. */}
        {exercise.progressionAdvice && counted === "reps" && <div className="progression-note"><strong>{exercise.progressionAction === "consider_small_load_step" ? "Progression check" : exercise.progressionAction === "hold_load_add_reps" ? "Rep target" : "Load guidance"}</strong><p>{exercise.progressionAdvice} {exercise.loadGuidance}</p></div>}
        {exercise.selectionReason && <p className="exercise-reason">{exercise.selectionReason}</p>}
        <details className="exercise-more" open>
          <summary>Notes and form</summary>
          <div className="exercise-extra-fields">
            <label className="field-label">Substituted movement <input maxLength={120} value={log.substitutionName} disabled={skipped} onChange={(event) => onUpdate((current) => ({ ...current, substitutionName: event.target.value }))} placeholder="Optional movement name" /></label>
            <label className="field-label">How did your form feel? <select value={log.formQuality} disabled={skipped} onChange={(event) => onUpdate((current) => ({ ...current, formQuality: event.target.value as ExerciseLog["formQuality"] }))}><option value="not_rated">Not rated</option><option value="sound">Controlled and comfortable</option><option value="needs_practice">Needs more practice</option></select><small className="field-hint">Load progression requires controlled form and no pain.</small></label>
            <label className="field-label">Exercise notes <textarea maxLength={2000} value={log.notes} disabled={skipped} onChange={(event) => onUpdate((current) => ({ ...current, notes: event.target.value }))} placeholder="How it felt, setup changes, or anything to remember" rows={2} /></label>
          </div>
        </details>
      </div>}

      {skipped && tab === "sets" && <button type="button" className="skip-exercise" onClick={toggleSkip}>Undo skip</button>}
      </div>
    </div>
  );
}

/**
 * A hold's stopwatch (plank, side plank): ▶ counts up, and at the set's target (the Sec box) it stops by itself, buzzes,
 * and saves the time and ticks the set. ■ stops early and saves the time held so far. It counts from the start time,
 * so a locked phone or a slow tab doesn't lose seconds.
 */
function SetStopwatch({ target, disabled, label, onDone }: { target: number | null; disabled: boolean; label: string; onDone: (seconds: number) => void }) {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  function stop(seconds: number) {
    setStartedAt(null);
    haptic("strong");
    if (seconds > 0) onDone(seconds);
  }
  const finish = useEffectEvent(stop);
  useEffect(() => {
    if (startedAt === null) return;
    const tick = window.setInterval(() => {
      const seconds = Math.floor((Date.now() - startedAt) / 1000);
      setElapsed(seconds);
      if (target && seconds >= target) finish(target);
    }, 200);
    return () => window.clearInterval(tick);
  }, [startedAt, target]);

  const running = startedAt !== null;
  const clock = `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}`;
  return (
    <button type="button" className={`pro-stopwatch ${running ? "running" : ""}`} disabled={disabled}
      aria-label={running ? `Stop ${label} at ${elapsed} seconds` : `Start the timer for ${label}${target ? `, stops at ${target} seconds` : ""}`}
      onClick={() => { if (running) stop(elapsed); else { setElapsed(0); setStartedAt(Date.now()); } }}>
      {running ? <><span aria-live="off">{clock}</span><Square aria-hidden="true" /></> : <Play aria-hidden="true" />}
    </button>
  );
}
