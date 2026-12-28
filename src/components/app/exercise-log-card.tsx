"use client";

import { useBackClose } from "@/components/app/use-back-close";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, Minus, Play, Plus, Square } from "lucide-react";
import { haptic } from "@/lib/haptics";
import { exerciseVideo, getDemoVideoLink } from "@/lib/exercise-media";
import { shortDate } from "@/lib/dates";
import { DEADLIFT_CHECKLIST, deadliftPace, deadliftStartWeight } from "@/lib/deadlifts";
import { isDeadliftVariation } from "@/lib/exercise-library";
import { setKind, setLabels, setName, SET_KINDS, type SetKind } from "@/lib/pro-tracking";
import { PlatesSheet } from "./plates-sheet";
import { ExerciseMenu, type ExerciseMenuItem } from "./exercise-menu";
import { ExerciseVideoPlayer } from "./exercise-video-player";
import { useFitTrack } from "./fit-track-provider";
import { MuscleThumb } from "./muscle-thumb";
import { describeLastPerformance, describeSet, displayToKg, formatWeight, kgToDisplay, lastLoadKg, setToSave, stepValue, type LastPerformance, type WeightUnit } from "@/lib/logging";
import type { ExerciseDefinition, ExerciseLog } from "@/lib/types";
import { setEntryProblem, statusForSets } from "@/lib/workout-tracking";
import { everLoaded, formatAmount, isBodyweight, trackingOf, UNIT_HEADING, UNIT_WORD, usesLoad } from "@/lib/tracking";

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
  /** One set at a time with big − and + (live workout). Off while correcting a finished workout, which keeps the table. */
  oneSet?: boolean;
  /** The main button once every set is done: "Next: …" or "Finish and review". */
  nextLabel?: string;
  onNext?: () => void;
  /** False for a moment after the button under the finger changed, so a double tap can't finish two sets. */
  tapOk?: () => boolean;
  /** The rest page covers the sets. */
  resting?: boolean;
  /** Workout-wide choices added to the "..." menu (rest timer, show all). */
  extraItems?: ExerciseMenuItem[];
}

type SetLog = ExerciseLog["sets"][number];

/** One exercise in the workout logger: what to do, what happened last time, and the sets to tick off. */
const STATUS_WORDS: Record<ExerciseLog["status"], string> = { not_started: "Not started", partial: "In progress", completed: "Done", skipped: "Skipped" };
type CardTab = "sets" | "notes";

export function ExerciseLogCard({ exercise, index, count, log, substitutedForName, last, unit, onUpdate, onAddSet, onOpenGuide, onSetCompleted, onSwap, hero = false, oneSet = false, nextLabel, onNext, tapOk = () => true, resting = false, extraItems = [] }: ExerciseLogCardProps) {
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
  useBackClose(() => setMenu(null), menu !== null);
  const [plates, setPlates] = useState(false);
  // Holds log seconds, cardio logs minutes (and km when it tracks distance); only reps and holds take a weight (R5).
  const tracking = trackingOf(exercise);
  const counted = tracking.unit;
  // Holds (planks) get a stopwatch in the weight column instead: the owner asked for it on 2026-12-09.
  const timed = counted === "seconds";
  // Bodyweight moves start without a weight box; "Add weight" opens it for this exercise (2026-12-28).
  const [weightFor, setWeightFor] = useState<string | null>(null);
  const loadedBefore = useMemo(() => everLoaded(exercise.id, state.sessions), [exercise.id, state.sessions]);
  const canLoad = usesLoad(tracking) && !timed;
  const showLoad = canLoad && (!isBodyweight(exercise) || loadedBefore || weightFor === exercise.id || log.sets.some((set) => (set.loadKg ?? 0) > 0));
  const showDistance = !showLoad && tracking.distance === true;

  // One set at a time: the first open set, unless a finished one was tapped to correct it.
  const [picked, setPicked] = useState<number | null>(null);
  const [stopwatchOn, setStopwatchOn] = useState(false);
  const openIndex = picked !== null && log.sets[picked] ? picked : log.sets.findIndex((set) => !set.completed);
  const openSet = oneSet && !skipped ? log.sets[openIndex] : undefined;
  function pick(setIndex: number | null) { setPicked(setIndex); setMenu(null); }
  const panel = useRef<HTMLDivElement>(null);
  // Many finished sets push the open one down: bring it into view (a frame later, after the page's own jump to the top).
  useEffect(() => {
    if (!oneSet || resting) return;
    const frame = requestAnimationFrame(() => panel.current?.scrollIntoView({ block: "nearest" }));
    return () => cancelAnimationFrame(frame);
  }, [oneSet, resting, openIndex]);

  /** Ticks a set. An empty one takes the numbers on screen (planned reps, last weight). */
  function finishSet(setIndex: number) {
    updateSet(setIndex, (item, current) => ({ ...item, ...setToSave(current, setIndex, last, showLoad), completed: true }));
    onSetCompleted();
  }

  function updateSet(setIndex: number, change: (set: SetLog, current: ExerciseLog) => SetLog) {
    onUpdate((current) => ({ ...current, sets: current.sets.map((item, i) => i === setIndex ? change(item, current) : item) }));
  }

  const withPrevious = (item: SetLog, previous: LastPerformance["sets"][number]): SetLog => ({ ...item, actualReps: previous.reps, loadKg: showLoad ? previous.loadKg : item.loadKg, ...(showDistance ? { distanceKm: previous.distanceKm ?? null } : {}) });

  /** Working set, warm-up, drop set or to failure, and "Remove this set". */
  const kindMenu = (setIndex: number, kind: SetKind) => menu === setIndex && <span className="pro-kind-menu" role="menu">
    {SET_KINDS.map((item) => <button key={item.id} type="button" role="menuitemradio" aria-checked={kind === item.id} className={`kind-${item.id}`} onClick={() => { updateSet(setIndex, (current) => { const { kind: _old, ...rest } = current; void _old; return item.id === "normal" ? rest : { ...rest, kind: item.id }; }); setMenu(null); }}>
      <b>{item.id === "normal" ? "1" : item.letter}</b><span><strong>{item.label}</strong><small>{item.note}</small></span>
    </button>)}
    {log.sets.length > 1 && <button type="button" role="menuitem" className="pro-kind-remove" onClick={() => { onUpdate((current) => ({ ...current, sets: current.sets.filter((_, i) => i !== setIndex) })); pick(null); }}><b>×</b><span><strong>Remove this set</strong></span></button>}
  </span>;

  const toggleSkip = () => onUpdate((current) => ({ ...current, status: current.status === "skipped" ? statusForSets(current.sets) : "skipped", sets: current.status === "skipped" ? current.sets : current.sets.map((set) => ({ ...set, completed: false })) }));
  const more = <ExerciseMenu name={exercise.name} items={[
    { label: "How to do it", onSelect: onOpenGuide },
    ...(onSwap ? [{ label: "Swap exercise", note: canSwap ? undefined : "Only before the first set", disabled: !canSwap, onSelect: onSwap }] : []),
    ...(counted === "reps" && showLoad ? [{ label: "Plates and warm-up", disabled: skipped, onSelect: () => { setTab("sets"); setPlates(true); } }] : []),
    { label: "Notes and tips", onSelect: () => setTab("notes") },
    ...extraItems,
    { label: skipped ? "Undo skip" : "Skip exercise", danger: !skipped, onSelect: () => { setTab("sets"); toggleSkip(); } },
  ]} />;
  /** The open set: its type, last time's numbers, and big − and + for the weight (or distance, or stopwatch) and the amount. */
  function setPanel(set: SetLog, setIndex: number) {
    const kind = setKind(set);
    const previous = last?.sets[setIndex] ?? null;
    const saved = setToSave(log, setIndex, last, showLoad);
    const problem = setEntryProblem(set);
    const lastTime = previous && describeSet({ reps: previous.reps, loadKg: showLoad ? previous.loadKg : null, distanceKm: showDistance ? previous.distanceKm : null }, unit, counted);
    const name = `${exercise.name} set ${labels[setIndex]}`;
    return <>
      <div className="set-panel-head">
        <span className="pro-set-cell">
          <button type="button" className="set-kind" aria-haspopup="menu" aria-expanded={menu === setIndex} aria-label={`${setName(log.sets, setIndex)}. Change set type`} onClick={() => setMenu(menu === setIndex ? null : setIndex)}>
            {setName(log.sets, setIndex)}{kind === "normal" && ` of ${log.sets.filter((item) => setKind(item) === "normal").length}`}<ChevronDown aria-hidden="true" />
          </button>
          {kindMenu(setIndex, kind)}
        </span>
        {previous && lastTime && <button type="button" className="set-last" aria-label={`Use last time: ${lastTime}`} onClick={() => updateSet(setIndex, (item) => withPrevious(item, previous))}>Last time {lastTime}</button>}
      </div>
      {showLoad && <Stepper label={`${name} weight`} unit={unit} value={set.loadKg === null ? null : kgToDisplay(set.loadKg, unit)} shown={saved.loadKg === null ? null : kgToDisplay(saved.loadKg, unit)}
        step={unit === "lb" ? 5 : 2.5} min={0} max={unit === "lb" ? 4400 : 2000} invalid={problem?.startsWith("weight")}
        onChange={(value) => updateSet(setIndex, (item) => ({ ...item, loadKg: value === null ? null : displayToKg(value, unit) }))} />}
      {showDistance && <Stepper label={`${name} distance`} unit="km" value={set.distanceKm ?? null} shown={set.distanceKm ?? null} step={0.5} min={0} max={1000}
        onChange={(value) => updateSet(setIndex, (item) => ({ ...item, distanceKm: value === null ? null : Math.round(value * 100) / 100 }))} />}
      {timed && <SetStopwatch target={saved.actualReps} disabled={set.completed} label={name} onRunning={setStopwatchOn}
        onDone={(seconds) => { updateSet(setIndex, (item) => ({ ...item, actualReps: seconds, completed: true })); pick(null); onSetCompleted(); }} />}
      <Stepper label={name} unit={UNIT_WORD[counted]} value={set.actualReps} shown={saved.actualReps} step={timed ? 5 : 1} min={1} max={1000} whole disabled={stopwatchOn} invalid={problem?.startsWith("reps")}
        onChange={(value) => updateSet(setIndex, (item) => ({ ...item, actualReps: value, completed: value === null ? false : item.completed }))} />
      {problem && <p className="pro-set-problem" role="alert">{setName(log.sets, setIndex)}: {problem}</p>}
    </>;
  }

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
      <div className={hero ? (oneSet && tab === "sets" ? "live-sets" : "live-panel") : "exercise-card-body"}>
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

      {oneSet ? log.sets.map((set, setIndex) => set === openSet
        ? <div key={setIndex} ref={panel} className="set-panel" role="group" aria-label={`${exercise.name}, ${setName(log.sets, setIndex)}`}>{setPanel(set, setIndex)}</div>
        : set.completed && <button key={setIndex} type="button" className="set-line" disabled={skipped} onClick={() => pick(setIndex)}
          aria-label={`${setName(log.sets, setIndex)} done: ${describeSet({ reps: set.actualReps, loadKg: set.loadKg, distanceKm: set.distanceKm }, unit, counted)}. Change it`}>
          <i><Check aria-hidden="true" /></i><strong>{setName(log.sets, setIndex)}</strong><span>{describeSet({ reps: set.actualReps, loadKg: set.loadKg, distanceKm: set.distanceKm }, unit, counted)}</span>
        </button>)
      : <div className="pro-sets" role="table" aria-label={`${exercise.name} sets`}>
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
                {kindMenu(setIndex, kind)}
              </span>
              <button type="button" className="pro-prev" disabled={!previous || skipped} aria-label={previous ? `Use last time: ${previous.reps} ${UNIT_WORD[counted]}${previous.loadKg ? ` at ${formatWeight(previous.loadKg, unit)}` : ""}${previous.distanceKm ? `, ${previous.distanceKm} km` : ""}` : "No previous set"}
                onClick={() => previous && updateSet(setIndex, (item) => withPrevious(item, previous))}>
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
                  if (checked) finishSet(setIndex);
                  else updateSet(setIndex, (item) => ({ ...item, completed: false }));
                }}><Check aria-hidden="true" /></button>
              {problem && <p className="pro-set-problem" role="alert">Set {labels[setIndex]}: {problem}</p>}
            </div>
          );
        })}
      </div>}
      {!(oneSet && skipped) && <div className="pro-set-actions">
        {openSet?.completed
          ? <button type="button" className="add-set pro-action" onClick={() => updateSet(openIndex, (item) => ({ ...item, completed: false }))}>Mark as not done</button>
          : <button type="button" className="add-set pro-action" disabled={skipped} onClick={onAddSet}><Plus aria-hidden="true" /> Add set</button>}
        {canLoad && !showLoad && <button type="button" className="add-set pro-action" disabled={skipped} onClick={() => setWeightFor(exercise.id)}><Plus aria-hidden="true" /> Add weight</button>}
      </div>}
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
      {/* The main button does what's next: finish the open set, save a corrected one, or move on. */}
      {onNext && tab === "sets" && (openSet
        ? <button type="button" className="button button-primary live-next" disabled={stopwatchOn || setEntryProblem(openSet) !== null}
          onClick={() => { if (!tapOk()) return; if (!openSet.completed) finishSet(openIndex); pick(null); }}>
          <span>{openSet.completed ? "Save" : "Finish"} {setName(log.sets, openIndex).toLowerCase()}</span><i aria-hidden="true"><Check /></i>
        </button>
        : <button type="button" className="button button-primary live-next" onClick={() => { if (tapOk()) onNext(); }}><span>{nextLabel}</span><i aria-hidden="true"><ArrowRight /></i></button>)}
    </div>
  );
}

/**
 * A hold's stopwatch (plank, side plank): ▶ counts up, and at the set's target (the Sec box) it stops by itself, buzzes,
 * and saves the time and ticks the set. ■ stops early and saves the time held so far. It counts from the start time,
 * so a locked phone or a slow tab doesn't lose seconds.
 */
function SetStopwatch({ target, disabled, label, onDone, onRunning }: { target: number | null; disabled: boolean; label: string; onDone: (seconds: number) => void; onRunning?: (running: boolean) => void }) {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  function stop(seconds: number) {
    setStartedAt(null);
    onRunning?.(false);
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

  // Leaving the set (notes, skip, another set) stops the watch with it.
  useEffect(() => () => onRunning?.(false), [onRunning]);

  const running = startedAt !== null;
  const clock = `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}`;
  return (
    <button type="button" className={`pro-stopwatch ${running ? "running" : ""}`} disabled={disabled}
      aria-label={running ? `Stop ${label} at ${elapsed} seconds` : `Start the timer for ${label}${target ? `, stops at ${target} seconds` : ""}`}
      onClick={() => { if (running) stop(elapsed); else { setElapsed(0); setStartedAt(Date.now()); onRunning?.(true); } }}>
      {running ? <><span aria-live="off">{clock}</span><Square aria-hidden="true" /></> : <Play aria-hidden="true" />}
    </button>
  );
}

/** A big number with − and + (live workout). The number itself can be tapped and typed over. `shown` is what a tap on Finish would save. */
function Stepper({ label, unit, value, shown, step, min, max, whole, disabled, invalid, onChange }: { label: string; unit: string; value: number | null; shown: number | null; step: number; min: number; max: number; whole?: boolean; disabled?: boolean; invalid?: boolean; onChange: (value: number | null) => void }) {
  const change = (by: number) => { haptic(); onChange(stepValue(shown, by, min, max, whole)); };
  return (
    <div className="set-stepper">
      <button type="button" disabled={disabled || shown === null || shown <= min} aria-label={`${label}: ${step} ${unit} less`} onClick={() => change(-step)}><Minus aria-hidden="true" /></button>
      <label>
        <input type="number" inputMode={whole ? "numeric" : "decimal"} min={min} max={max} step={whole ? 1 : "any"} aria-label={`${label} in ${unit}`} aria-invalid={invalid || undefined} disabled={disabled}
          placeholder={shown === null ? "—" : String(shown)} value={value ?? ""} onChange={(event) => onChange(event.target.value === "" ? null : Number(event.target.value))} />
        <small>{unit}</small>
      </label>
      <button type="button" disabled={disabled || (shown !== null && shown >= max)} aria-label={`${label}: ${step} ${unit} more`} onClick={() => change(step)}><Plus aria-hidden="true" /></button>
    </div>
  );
}
