"use client";

import { MissedDaysList } from "@/components/app/missed-days-card";
import { CoachReviewCard } from "@/components/app/coach-review-card";
import { LevelPanel } from "@/components/app/level-panel";
import { BodyPanel } from "@/components/app/body-panel";
import { FlexibilityCard } from "@/components/app/flexibility-card";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Activity, CalendarCheck, Check, ChevronRight, Clock, Dumbbell, Target, Trophy } from "lucide-react";
import { Card } from "@/components/ui/card";
import { ListRow } from "@/components/ui/list-row";
import { Segmented } from "@/components/ui/segmented";
import { useFitTrack } from "@/components/app/fit-track-provider";
import { HistoryDetailModal } from "@/components/app/history-detail-modal";
import { calculateAchievements, yogaAchievements } from "@/lib/achievements";
import { challengeProgress, yogaStats } from "@/lib/yoga";
import { dateLabel, shortDate, weekdayOf } from "@/lib/dates";
import { LineChart } from "@/components/app/line-chart";
import { displayToKg, formatWeight, kgToDisplay } from "@/lib/logging";
import { bodyWeightTrend, buildExercisePerformance, buildProgressTimeline, calculateConsistency, calculatePersonalRecords, calculateRecoveryMetrics, createProgressDateRange, recordedSessionStatus, upsertBodyWeightEntry, validateBodyWeightEntry } from "@/lib/progress";
import { saveCloudBodyWeightEntry } from "@/lib/supabase-repository";
import type { WorkoutSession } from "@/lib/types";
import { CountUp } from "@/components/ui/count-up";
import { EmptyState } from "@/components/ui/empty-state";
import { Sheet } from "@/components/ui/sheet";
import { ExerciseThumb } from "@/components/app/exercise-thumb";
import { Medal } from "@/components/app/medal";
import { Rozi } from "@/components/app/rozi";
import { LEVELS, levelProgress, levelTitle } from "@/lib/levels";
import { missedDayHistory } from "@/lib/missed-days";
import { strengthAnswer, type StrengthAnswer } from "@/lib/strength";
import { getExerciseDefinition } from "@/lib/templates";
import { trackingOf, UNIT_WORD } from "@/lib/tracking";
import { weeklyReport } from "@/lib/recovery";
import { findPlateaus } from "@/lib/insights";
import { weekDates } from "@/lib/dates";

type ProgressTab = "overview" | "strength" | "body";

/** What a tile on the Overview opens. "badges" and "level" can also be opened by a link: /progress?view=overview&open=badges. */
const PANELS = { weeks: "Last 4 weeks", level: "Your level", badges: "Badges", history: "Workout history", missed: "Missed workouts" } as const;
type Panel = keyof typeof PANELS;

function progressStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    completed: "Completed",
    partial: "Partial workout",
    skipped: "Skipped",
    planned: "Planned · no workout logged",
    in_progress: "In progress",
    rest_day: "Scheduled rest · inferred",
    no_record: "No session recorded",
    not_started: "Before training start",
  };
  return labels[status] ?? status.replaceAll("_", " ");
}

/** One badge: a medal, or a grey circle with the count so far. Tap it to read how it is earned. */
function BadgeItem({ item }: { item: ReturnType<typeof calculateAchievements>[number] }) {
  const [open, setOpen] = useState(false);
  return (
    <li>
      <button type="button" className={`badge ${item.earned ? "earned" : ""}`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Medal id={item.id} earned={item.earned} />
        <strong>{item.title}</strong>
        <small>{item.earned ? "Earned" : `${item.current} / ${item.target}`}</small>
        {open && <em>{item.description}</em>}
      </button>
    </li>
  );
}

/** The answer in plain words: a headline, and the numbers it comes from. */
function strengthWords(answer: StrengthAnswer, name: string, amount: (value: number) => string, load: (kg: number) => string, stalled: boolean): { title: string; text: string } {
  const value = answer.measure === "load" ? load : amount;
  const change = `${value(answer.from)} to ${value(answer.to)} since ${shortDate(answer.since)}`;
  if (answer.verdict === "early") return { title: "Too early to say", text: `Log ${name} in ${3 - answer.workouts} more ${answer.workouts === 2 ? "workout" : "workouts"} and the answer shows here.` };
  if (answer.verdict === "up") return { title: "Yes, you are", text: answer.heldLoadKg === null ? `${name}: ${change}` : `${name}: the same ${load(answer.heldLoadKg)}, from ${change}` };
  if (answer.verdict === "down") return { title: "Lower than before", text: `${name}: ${change}. Lighter weeks happen; build back up step by step.` };
  if (stalled) return { title: "Holding steady", text: `${name} has no new best in the last 3 weeks. “Stalled lifts” below has an idea to try.` };
  if (answer.same > 1) return { title: "Holding steady", text: `The same ${value(answer.to)} for your last ${answer.same} workouts.${answer.measure === "load" ? " Try one more rep next time." : ""}` };
  return { title: "Holding steady", text: answer.to < answer.best ? `${name}: ${value(answer.to)} last time. Your best lately is ${value(answer.best)}.` : `${name}: ${change}` };
}

export function ProgressScreen() {
  const { state, getState, updateState, browserClient, currentDate, recordedSessions, weightUnit, yogaLog, yogaDays } = useFitTrack();
  // Three parts (2026-12-22). Links from other pages pick one with ?view=, so their #anchor is on the page to scroll to.
  const params = useSearchParams();
  const router = useRouter();
  const view = params.get("view");
  // The open panel: tapped here, or named by the link. Closing a linked one also tidies the address, so the link works again.
  const linked = params.get("open");
  const [tapped, setTapped] = useState<Panel | null>(null);
  const [linkClosed, setLinkClosed] = useState(false);
  if (linkClosed && !linked) setLinkClosed(false);
  const panel = tapped ?? (!linkClosed && linked && linked in PANELS ? linked as Panel : null);
  function closePanel() {
    setTapped(null);
    if (!linked) return;
    setLinkClosed(true);
    router.replace("/progress?view=overview", { scroll: false });
  }
  const [picked, setPicked] = useState<{ view: string | null; tab: ProgressTab } | null>(null);
  const tab: ProgressTab = picked && picked.view === view ? picked.tab : view === "strength" || view === "body" ? view : "overview";
  const [selectedHistorySession, setSelectedHistorySession] = useState<WorkoutSession | null>(null);
  const [progressExerciseId, setProgressExerciseId] = useState("");
  const [allSessions, setAllSessions] = useState(false);
  const [bodyWeightDate, setBodyWeightDate] = useState("");
  const [bodyWeightInput, setBodyWeightInput] = useState("");
  const [bodyWeightSaving, setBodyWeightSaving] = useState(false);
  const [bodyWeightError, setBodyWeightError] = useState("");
  const [bodyWeightNotice, setBodyWeightNotice] = useState("");

  const historySessions = [...recordedSessions].sort((a, b) => b.date.localeCompare(a.date));
  const lastDone = historySessions.find((session) => session.status === "completed");
  const progressRange = createProgressDateRange(currentDate, 28);
  const progressTimeline = buildProgressTimeline(state.profile, recordedSessions, currentDate, 28, yogaDays);
  const consistency = calculateConsistency(state.profile, recordedSessions, currentDate, 28, yogaDays);
  const exerciseProgress = buildExercisePerformance(recordedSessions);
  // The moves with the most logged workouts come first; the order never moves when you pick one.
  const pickable = [...exerciseProgress].sort((a, b) => b.records.length - a.records.length);
  const selectedProgressExercise = exerciseProgress.find((item) => item.exerciseId === progressExerciseId) ?? pickable[0];
  const performanceRecords = selectedProgressExercise?.records.filter((record) => record.completedSets > 0).slice(-8) ?? [];
  const loadPoints = performanceRecords.flatMap((record) => {
    const loads = record.sets.filter((set) => set.completed && set.loadKg !== null && set.loadKg > 0).map((set) => set.loadKg as number);
    return loads.length ? [{ label: shortDate(record.date), value: kgToDisplay(Math.max(...loads), weightUnit) }] : [];
  });
  const personalRecords = calculatePersonalRecords(recordedSessions);
  const recoveryMetrics = calculateRecoveryMetrics(recordedSessions, currentDate, 28);
  const weightTrend = bodyWeightTrend(state.bodyWeightEntries);
  const recentWeightTrend = weightTrend.slice(-8);
  const recentSessions = recordedSessions.filter((session) => progressRange && session.date >= progressRange.startDate && session.date <= progressRange.endDate);
  const yogaOnly = state.profile.trainingStyle === "yoga";
  const doneWord = (count: number) => yogaOnly ? (count === 1 ? "yoga day" : "yoga days") : count === 1 ? "workout" : "workouts";
  const completedRecentSessions = yogaOnly ? progressTimeline.filter((day) => day.status === "completed").length : recentSessions.filter((session) => session.status === "completed").length;
  // Yoga (Phase 3): shown once someone does yoga or chose Yoga / Both; strength-only people see nothing new.
  const showYoga = yogaLog.length > 0 || (state.profile.trainingStyle ?? "strength") !== "strength";
  const yoga = useMemo(() => yogaStats(yogaLog, currentDate), [yogaLog, currentDate]);
  const achievements = [
    ...(yogaOnly ? [] : calculateAchievements(recordedSessions, state.profile.sessionsPerWeek, personalRecords.length)),
    ...(showYoga ? yogaAchievements(yogaLog, challengeProgress(yogaLog, currentDate).done) : []),
  ];
  // The week's story (Phase 5): the same summary as "Your week with Rozi", told in one line.
  const week = useMemo(() => weeklyReport(state.profile, recordedSessions, weekDates(currentDate)[0], currentDate, yogaDays), [state.profile, recordedSessions, currentDate, yogaDays]);
  const plateaus = useMemo(() => findPlateaus(recordedSessions, state.profile, currentDate), [recordedSessions, state.profile, currentDate]);
  // Badges: earned first, then the closest to earning.
  const earnedBadges = achievements.filter((item) => item.earned);
  const nextBadges = achievements.filter((item) => !item.earned).sort((a, b) => b.current / b.target - a.current / a.target);
  const level = levelProgress(state.profile, recordedSessions, currentDate);
  const missedLately = missedDayHistory(recordedSessions).filter((day) => progressRange && day.date >= progressRange.startDate && day.date <= progressRange.endDate).length;
  const thisWeek = weekDates(currentDate).map((date) => ({ date, done: yogaDays.includes(date) || recordedSessions.some((session) => session.date === date && session.status === "completed") }));
  const doneDays = thisWeek.filter((day) => day.done).map((day) => dateLabel(day.date, { weekday: "long" }));
  // Strength: one answer and one chart for the chosen move.
  const unitWord = UNIT_WORD[trackingOf(selectedProgressExercise?.exerciseId).unit];
  const stalled = plateaus.some((item) => item.exerciseId === selectedProgressExercise?.exerciseId);
  const answer = strengthAnswer(performanceRecords, stalled);
  const words = answer && selectedProgressExercise && strengthWords(answer, selectedProgressExercise.exerciseName, (value) => `${value} ${unitWord}`, (kg) => formatWeight(kg, weightUnit), stalled);
  const amountChart = selectedProgressExercise && <LineChart points={performanceRecords.map((record) => ({ label: shortDate(record.date), value: record.completedReps }))} formatValue={(value) => `${value} ${unitWord}`} ariaLabel={`${unitWord[0].toUpperCase()}${unitWord.slice(1)} completed for ${selectedProgressExercise.exerciseName} across ${performanceRecords.length} saved workouts`} />;

  async function saveBodyWeight(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (bodyWeightSaving) return;
    setBodyWeightError("");
    setBodyWeightNotice("");
    const weightKg = bodyWeightInput.trim() === "" ? Number.NaN : displayToKg(Number(bodyWeightInput), weightUnit);
    const errors = validateBodyWeightEntry(bodyWeightDate || currentDate, weightKg, currentDate);
    if (errors.length) {
      setBodyWeightError(errors.join(" "));
      return;
    }
    const measuredOn = bodyWeightDate || currentDate;
    const draft = { id: `weight-${state.profile.id}-${measuredOn}`, measuredOn, weightKg };
    setBodyWeightSaving(true);
    try {
      if (state.mode === "supabase" && !browserClient) throw new Error("Supabase is unavailable. Refresh the page and try again.");
      const saved = state.mode === "supabase" ? await saveCloudBodyWeightEntry(browserClient as NonNullable<typeof browserClient>, state.profile.id, draft) : draft;
      const latest = getState();
      updateState({ ...latest, bodyWeightEntries: upsertBodyWeightEntry(latest.bodyWeightEntries, saved) });
      setBodyWeightInput("");
      setBodyWeightNotice(`Measurement saved for ${dateLabel(measuredOn, { month: "short", day: "numeric", year: "numeric" })}.`);
    } catch (error) {
      setBodyWeightError(error instanceof Error ? error.message : "The measurement could not be saved. Please try again.");
    } finally {
      setBodyWeightSaving(false);
    }
  }

  return (
    <>
      <section className="progress">
        <Segmented label="Progress sections" value={tab} onChange={(next) => setPicked({ view, tab: next })}
          options={[{ value: "overview", label: "Overview" }, { value: "strength", label: "Strength" }, { value: "body", label: "Body" }]} />
        {tab === "overview" && <>
        <article className="panel progress-week">
          <Rozi mood="report-card" size={104} priority className="progress-week-rozi" />
          <p className="today-tag">This week</p>
          <h2>{week.rozi}</h2>
          <p className="today-meta">{week.completed} of {state.profile.sessionsPerWeek} {doneWord(state.profile.sessionsPerWeek)}{yogaOnly && !week.sets ? "" : ` · ${week.sets} ${week.sets === 1 ? "set" : "sets"}`}{week.newRecords.length ? ` · ${week.newRecords.length} new ${week.newRecords.length === 1 ? "record" : "records"}` : ""}</p>
          <div className="progress-days" role="img" aria-label={doneDays.length ? `Trained on ${doneDays.join(", ")}` : "No training days yet this week"}>
            {thisWeek.map((day, index) => <span key={day.date}>{"MTWTFSS"[index]}<b className={day.done ? "on" : ""}>{day.done ? <Check aria-hidden="true" /> : Number(day.date.slice(-2))}</b></span>)}
          </div>
          <Link href="/report" className="wide-link">Your week with Rozi<ChevronRight aria-hidden="true" /></Link>
        </article>
        {/* R14: what to change in your plan, from your logged weeks. */}
        {!yogaOnly && <CoachReviewCard />}
        {/* Tiles (Phase 4, 2026-12-25): the answer on the page, everything behind it in a panel from the bottom. */}
        <div className="progress-tiles">
          <button type="button" className="panel progress-tile wide" onClick={() => setTapped("weeks")}>
            <small>{PANELS.weeks}</small>
            <strong>{consistency?.percent === null || consistency?.percent === undefined ? "Just getting started" : `${consistency.percent}% on plan`}</strong>
            <span>{completedRecentSessions} {doneWord(completedRecentSessions)} · {personalRecords.length} personal {personalRecords.length === 1 ? "record" : "records"}</span>
            <span className="tile-dots" aria-hidden="true">{progressTimeline.map((day) => <i key={day.date} className={day.status === "completed" ? "on" : ""} />)}</span>
          </button>
          <button type="button" className="panel progress-tile" onClick={() => setTapped("level")}>
            <small>{PANELS.level}</small>
            <strong className="tile-word">{levelTitle(level.level)}</strong>
            <span>{level.next ? `${level.requirements.filter((item) => item.met).length} of ${level.requirements.length} done for ${levelTitle(level.next)}` : "The top level"}</span>
            <span className="tile-bars" aria-hidden="true">{LEVELS.map((item, index) => <i key={item} className={index < LEVELS.indexOf(level.level) ? "past" : index === LEVELS.indexOf(level.level) ? "on" : ""} />)}</span>
          </button>
          <button type="button" className="panel progress-tile" onClick={() => setTapped("badges")}>
            <small>{PANELS.badges}</small>
            <strong>{earnedBadges.length} of {achievements.length}</strong>
            <span className="tile-medals">{(earnedBadges.length ? earnedBadges.slice(-3) : nextBadges.slice(0, 3)).map((item) => <Medal key={item.id} id={item.id} earned={item.earned} />)}</span>
          </button>
          <button type="button" className="panel progress-tile short" onClick={() => setTapped("history")}>
            <small>{PANELS.history}</small>
            <strong>{historySessions.length ? `${historySessions.length} saved` : "None yet"}</strong>
            <span>{lastDone ? `Last: ${dateLabel(lastDone.date, { weekday: "short", month: "short", day: "numeric" })}` : "Finished ones show here"}</span>
          </button>
          <button type="button" className="panel progress-tile short" onClick={() => setTapped("missed")}>
            <small>{PANELS.missed}</small>
            <strong>{missedLately ? `${missedLately} noted` : "None noted"}</strong>
            <span>In the last 4 weeks</span>
          </button>
        </div>
        <details className="why-plan">
          <summary>How these numbers are worked out</summary>
          <p>Consistency is the number of planned training days with a completed session, divided by all planned training days since you started, over the 28 days ending today. Started, planned, and unlogged days do not count as completed.</p>
          <p>A personal record is the heaviest load you logged on a completed set. Nothing is estimated. Achievements count only completed, saved sessions.</p>
          <small>Each saved session keeps the plan and rule version it was made with. Signed-in accounts load the most recent 300 sessions and 1,000 body-weight entries.</small>
        </details>
        </>}
        {tab === "strength" && <>
        {selectedProgressExercise && <div className="move-picker" role="group" aria-label="Choose an exercise">
          {pickable.map((item) => {
            const exercise = getExerciseDefinition(item.exerciseId);
            const on = item === selectedProgressExercise;
            return <button key={item.exerciseId} type="button" aria-pressed={on} onClick={() => setProgressExerciseId(item.exerciseId)}>
              {exercise ? <ExerciseThumb exercise={exercise} /> : <span className="exercise-thumb"><Dumbbell aria-hidden="true" /></span>}
              {item.exerciseName}
            </button>;
          })}
        </div>}
        <div className="progress-two-column">
          <article className="panel progress-panel strength-answer">
            {selectedProgressExercise ? (words ? <>
              <small>Are you getting stronger?</small>
              <h2>{words.title}</h2>
              <p>{words.text}</p>
              {loadPoints.length > 1
                ? <LineChart key={selectedProgressExercise.exerciseId} points={loadPoints} formatValue={(value) => `${value} ${weightUnit}`} ariaLabel={`Heaviest recorded load for ${selectedProgressExercise.exerciseName} across ${loadPoints.length} saved workouts`} />
                : amountChart}
              <button type="button" className="wide-link" onClick={() => setAllSessions(true)}>See {unitWord} and every session<ChevronRight aria-hidden="true" /></button>
            </> : <div className="empty-inline">No completed set performance is recorded for this exercise yet.</div>)
              : <EmptyState mood="upper-body" title="No exercise results yet" text="Your set and rep trends appear here after you log workouts." />}
          </article>
          <article className="panel progress-panel">
            <div className="panel-title"><h3>Personal records</h3>{personalRecords.length > 0 && <span className="panel-count">{personalRecords.length} lifts</span>}</div>
            {/* The top few show; the rest and the fine print fold away so the card stays short (docs/DESIGN.md §1). */}
            {personalRecords.length ? <>
              <div className="record-list">{personalRecords.slice(0, RECORDS_SHOWN).map((record) => <RecordRow key={record.exerciseId} record={record} unit={weightUnit} />)}</div>
              {personalRecords.length > RECORDS_SHOWN && <details className="progress-more">
                <summary>Show {personalRecords.length - RECORDS_SHOWN} more</summary>
                <div className="record-list">{personalRecords.slice(RECORDS_SHOWN).map((record) => <RecordRow key={record.exerciseId} record={record} unit={weightUnit} />)}</div>
              </details>}
            </> : <div className="empty-inline">No recorded weighted sets yet. Unweighted sets and missing loads do not create a weight record.</div>}
            <details className="progress-more">
              <summary>How records are counted</summary>
              <p className="metric-definition">A record is the heaviest load on a completed set with reps logged. It isn’t an estimated one-rep max. Swapped exercises count under the swapped movement’s name.</p>
            </details>
          </article>
        </div>
        {plateaus.length > 0 && <article className="panel progress-plateaus">
          <div className="panel-title"><h3>Stalled lifts</h3><span className="panel-count">No gain for 3+ weeks</span></div>
          <ul className="plateau-list">{plateaus.slice(0, 3).map((item) => <li key={item.exerciseId}><strong>{item.name}</strong><span>{item.advice}</span></li>)}</ul>
        </article>}
        </>}
        {tab === "body" && <>
        <h2 className="progress-section" id="body">Body</h2>
        <div className="progress-two-column">
          <BodyPanel />
          <article className="panel progress-panel bodyweight-panel">
            <div className="section-heading"><div><h3>Body weight <span className="optional-tag">OPTIONAL</span></h3><p>Private dated measurements. Leaving this blank does not affect your plan.</p></div></div>
            {state.mode === "supabase" && !state.bodyWeightAvailable ? <div className="empty-inline">Body-weight tracking isn’t available right now. Your workouts still save normally.</div> : <>
              <form className="bodyweight-form" onSubmit={saveBodyWeight}>
                <label className="field-label">Date<input type="date" max={currentDate} value={bodyWeightDate || currentDate} onChange={(event) => setBodyWeightDate(event.target.value)} /></label>
                <label className="field-label">Weight ({weightUnit})<input type="number" min={weightUnit === "lb" ? 44 : 20} max={weightUnit === "lb" ? 1102 : 500} step={weightUnit === "lb" ? 0.1 : 0.01} inputMode="decimal" value={bodyWeightInput} onChange={(event) => setBodyWeightInput(event.target.value)} placeholder="Optional" /></label>
                <button className="button button-primary" type="submit" disabled={bodyWeightSaving}>{bodyWeightSaving ? "Saving…" : "Save measurement"}</button>
              </form>
              {bodyWeightError && <p role="alert" className="form-error">{bodyWeightError}</p>}{bodyWeightNotice && <p role="status" className="success-note">{bodyWeightNotice}</p>}
              {weightTrend.length ? <><p className="chart-caption">Your recent measurements. Exact values are under “See every measurement”.</p><LineChart points={recentWeightTrend.map((entry) => ({ label: shortDate(entry.date), value: kgToDisplay(entry.weightKg, weightUnit) }))} formatValue={(value) => `${value} ${weightUnit}`} ariaLabel={`Recorded body weight across ${recentWeightTrend.length} recent dates`} /><details className="progress-more"><summary>See every measurement</summary><div className="progress-table-scroll"><table className="progress-table"><thead><tr><th scope="col">Date</th><th scope="col">Recorded body weight</th></tr></thead><tbody>{weightTrend.slice().reverse().map((entry) => <tr key={entry.date}><th scope="row">{dateLabel(entry.date, { month: "short", day: "numeric", year: "numeric" })}</th><td>{formatWeight(entry.weightKg, weightUnit)}</td></tr>)}</tbody></table></div></details></> : <div className="empty-inline">No body-weight measurements recorded. Add one only if it is useful to you.</div>}
            </>}
          </article>
        </div>
        {showYoga && <>
          <h2 className="progress-section">Yoga</h2>
          <article className="panel yoga-progress">
            <div className="yoga-progress-stats">
              <div><small>This week</small><strong>{yoga.weekMinutes} min</strong></div>
              <div><small>Flows finished</small><strong>{yoga.flows}</strong></div>
              <div><small>All yoga</small><strong>{yoga.totalMinutes} min</strong></div>
            </div>
            {yoga.favourite && <p className="yoga-progress-fav">Favourite: <strong>{yoga.favourite.title}</strong> · {yoga.favourite.count} {yoga.favourite.count === 1 ? "time" : "times"}</p>}
            {yoga.flows > 0
              ? <><p className="chart-caption">Yoga minutes per week, last 8 weeks.</p><LineChart points={yoga.weeks.map((week) => ({ label: shortDate(week.start), value: week.minutes }))} formatValue={(value) => `${value} min`} ariaLabel="Yoga minutes per week over the last 8 weeks" /></>
              : <div className="empty-inline">Finish a flow on the Yoga tab and your minutes show here.</div>}
          </article>
          <FlexibilityCard />
        </>}
        <h2 className="progress-section">Recovery</h2>
          <article className="panel progress-panel">
            <div className="section-heading"><div><h3>Recovery & exercise patterns</h3><p>Available check-ins, post-workout feedback, and explicit skips · last 28 days</p></div></div>
            {recoveryMetrics && (recoveryMetrics.checkInCount || recoveryMetrics.reviewCount || recoveryMetrics.skippedExercises.length) ? <>
              <div className="recovery-grid"><div><small>PRE-WORKOUT CHECK-INS</small><strong>{recoveryMetrics.checkInCount}</strong></div><div><small>AVERAGE ENERGY · CHECK-INS</small><strong>{recoveryMetrics.averageEnergy ?? "—"}{recoveryMetrics.averageEnergy === null ? "" : " / 5"}</strong></div><div><small>AVERAGE SORENESS · CHECK-INS</small><strong>{recoveryMetrics.averageSoreness ?? "—"}{recoveryMetrics.averageSoreness === null ? "" : " / 5"}</strong></div><div><small>ENERGY AFTER · {recoveryMetrics.reviewCount} REVIEWS</small><strong>{recoveryMetrics.averageEnergyAfter ?? "—"}{recoveryMetrics.averageEnergyAfter === null ? "" : " / 5"}</strong></div><div><small>PAIN REPORTED BEFORE</small><strong>{recoveryMetrics.painCheckIns} / {recoveryMetrics.checkInCount}</strong></div><div><small>DISCOMFORT AFTER · {recoveryMetrics.reviewCount} REVIEWS</small><strong>{recoveryMetrics.postWorkoutDiscomfortReports}</strong></div></div>
              {recoveryMetrics.skippedExercises.length > 0 && <div className="skip-patterns"><h4>Exercises marked skipped</h4>{recoveryMetrics.skippedExercises.map((item) => <p key={item.exerciseId}>{item.exerciseName} · {item.count} {item.count === 1 ? "time" : "times"}, last {shortDate(item.latestDate)}</p>)}</div>}
              {recoveryMetrics.painCheckIns > 0 && <p className="pain-note">Pain was reported before one or more workouts. RozFit does not diagnose the cause; stop any painful movement and consider professional assessment when appropriate.</p>}
            </> : <div className="empty-inline">No check-in, recovery, or skipped-exercise feedback is recorded for this date range.</div>}
          </article>
        <Card padding="md" className="progress-more"><ListRow href="/recovery" title="Recovery map" detail="Which muscles are ready" leading={<span className="profile-link-icon"><Activity aria-hidden="true" /></span>} /></Card>
        </>}
      </section>
      {panel && <Sheet key={panel} title={PANELS[panel]} onClose={closePanel} className="progress-sheet">
        {panel === "weeks" && <>
        <div className="stat-row">
          <article className="panel stat"><span className="stat-ico"><Target aria-hidden="true" /></span><strong>{consistency?.percent === null || consistency?.percent === undefined ? "—" : <><CountUp value={consistency.percent} />%</>}</strong><small>Consistency</small><em>{consistency?.completedScheduledDays ?? 0} of {consistency?.scheduledDays ?? 0} planned days · 4 weeks</em></article>
          <article className="panel stat"><span className="stat-ico"><CalendarCheck aria-hidden="true" /></span><strong><CountUp value={completedRecentSessions} /></strong><small>{yogaOnly ? "Yoga days" : "Workouts"}</small><em>Finished in the last 4 weeks</em></article>
          <article className="panel stat"><span className="stat-ico"><Trophy aria-hidden="true" /></span><strong><CountUp value={personalRecords.length} /></strong><small>Personal records</small><em>Heaviest logged set per exercise</em></article>
        </div>
        <article className="panel">
          <div className="panel-title"><h3>Last 4 weeks</h3>{!yogaOnly && <span className="panel-count">Tap a marked day to review it</span>}</div>
          <div className="activity-grid" role="list">
            {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => <span key={`${day}-${index}`} className="activity-head" aria-hidden="true">{day}</span>)}
            {Array.from({ length: progressTimeline.length ? (weekdayOf(progressTimeline[0].date) + 6) % 7 : 0 }, (_, index) => <span key={`blank-${index}`} />)}
            {progressTimeline.map((day) => {
              const label = `${dateLabel(day.date, { weekday: "long", month: "long", day: "numeric" })}: ${progressStatusLabel(day.status)}`;
              const content = <>{day.status === "completed" ? <Check aria-hidden="true" /> : Number(day.date.slice(-2))}</>;
              return day.session
                ? <button key={day.date} role="listitem" className={`activity-day ${day.status} ${day.date === currentDate ? "today" : ""}`} aria-label={`${label}. Open details`} onClick={() => setSelectedHistorySession(day.session!)}>{content}</button>
                : <span key={day.date} role="listitem" className={`activity-day ${day.status} ${day.date === currentDate ? "today" : ""}`} aria-label={label}>{content}</span>;
            })}
          </div>
          <p className="week-key"><span className="key done" /> Done <span className="key partial" /> Started <span className="key missed" /> Planned day, nothing logged <span className="key rest" /> Rest</p>
          <Link href="/streak" className="text-button">See the full streak calendar</Link>
        </article>
        </>}
        {panel === "level" && <LevelPanel />}
        {panel === "badges" && <>
          <p className="modal-subtitle">{earnedBadges.length} of {achievements.length} earned · tap one to see how</p>
          <ul className="badge-grid">{[...earnedBadges, ...nextBadges].map((item) => <BadgeItem key={item.id} item={item} />)}</ul>
        </>}
        {panel === "history" && <>
          {historySessions.length ? <>
            <div className="recent-rows">{historySessions.slice(0, HISTORY_SHOWN).map((session) => <HistoryRow key={session.id} session={session} onOpen={setSelectedHistorySession} />)}</div>
            {historySessions.length > HISTORY_SHOWN && <details className="progress-more">
              <summary>Show {historySessions.length - HISTORY_SHOWN} older</summary>
              <div className="recent-rows">{historySessions.slice(HISTORY_SHOWN).map((session) => <HistoryRow key={session.id} session={session} onOpen={setSelectedHistorySession} />)}</div>
            </details>}
          </> : <EmptyState mood="workout" title="No workouts yet" text="Finish your first session and it shows up here with every set." action={{ label: "Go to Train", href: "/today" }} />}
        </>}
        {panel === "missed" && <MissedDaysList sessions={recordedSessions} />}
      </Sheet>}
      {allSessions && selectedProgressExercise && <Sheet title={selectedProgressExercise.exerciseName} onClose={() => setAllSessions(false)} className="progress-sheet">
        <p className="chart-caption">Total {unitWord} completed per workout.</p>
        {amountChart}
        <h3>Every session</h3>
        <p className="chart-caption">What you did, next to the prescribed target.</p>
        <div className="progress-table-scroll"><table className="progress-table performance-table"><thead><tr><th scope="col">Date</th><th scope="col">Prescribed target</th><th scope="col">Completed actual</th><th scope="col">Recorded loads</th></tr></thead><tbody>{performanceRecords.slice().reverse().map((record) => <tr key={record.date}><th scope="row">{shortDate(record.date)}</th><td>{record.plannedSets} × {record.plannedReps} {unitWord}</td><td>{record.completedSets} sets · {record.completedReps} {unitWord}</td><td>{record.sets.filter((set) => set.completed && set.loadKg !== null).map((set) => formatWeight(set.loadKg as number, weightUnit)).join(", ") || "No load recorded"}</td></tr>)}</tbody></table></div>
      </Sheet>}
      {selectedHistorySession && <HistoryDetailModal session={selectedHistorySession} onClose={() => setSelectedHistorySession(null)} />}
    </>
  );
}

/** Progress lists show this many rows; the rest open under "Show more". */
const RECORDS_SHOWN = 5;
const HISTORY_SHOWN = 5;

function RecordRow({ record, unit }: { record: ReturnType<typeof calculatePersonalRecords>[number]; unit: Parameters<typeof formatWeight>[1] }) {
  return (
    <div className="record-row"><span className="record-icon"><Trophy aria-hidden="true" /></span><div><strong>{record.exerciseName}</strong><small>{formatWeight(record.loadKg, unit)} × {record.reps} reps · {shortDate(record.date)}</small></div></div>
  );
}

function HistoryRow({ session, onOpen }: { session: WorkoutSession; onOpen: (session: WorkoutSession) => void }) {
  const status = recordedSessionStatus(session);
  const setsDone = session.exerciseLogs.reduce((sum, item) => sum + item.sets.filter((set) => set.completed).length, 0);
  return (
    <button className="recent-item" onClick={() => onOpen(session)}>
      <span className={`recent-check ${status === "completed" ? "" : "pending"}`}>{status === "completed" ? <Check aria-hidden="true" /> : <Clock aria-hidden="true" />}</span>
      <span className="recent-text"><strong>{session.plan.title}</strong><small>{dateLabel(session.date, { weekday: "short", month: "short", day: "numeric" })} · {progressStatusLabel(status)}{setsDone ? ` · ${setsDone} ${setsDone === 1 ? "set" : "sets"}` : ""}{session.review ? ` · effort ${session.review.effort}/10` : ""}</small></span>
      <ChevronRight aria-hidden="true" />
    </button>
  );
}
