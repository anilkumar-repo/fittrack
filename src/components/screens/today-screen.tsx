"use client";

import { WarmUpCard, warmUpHref } from "@/components/app/mobility-suggestion";
import { clearWorkoutNotification, minutesSince, notifyWorkoutStarted, updateWorkoutNotification, workoutStartedAt } from "@/lib/session-notify";
import { notifyBuddies } from "@/lib/buddies-repository";
import { levelTitle } from "@/lib/levels";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronRight, Play, RefreshCw, Timer, X } from "lucide-react";
import { Chip } from "@/components/ui/chip";
import Link from "next/link";
import { ShareWorkoutSheet } from "./chats-screen";
import { Rozi, RoziEffort } from "@/components/app/rozi";
import { SharePictureSheet } from "@/components/app/share-picture-sheet";
import { WorkoutCelebration } from "@/components/app/workout-celebration";
import { WorkoutDone } from "@/components/app/workout-done";
import { CareNote } from "@/components/app/health-questions";
import { careOf } from "@/lib/care";
import { weeksWithRozfit } from "@/lib/program";
import { CheckInSheet } from "@/components/app/check-in-sheet";
import { SkipTodaySheet } from "@/components/app/skip-today-sheet";
import { canLogLate, lateLogSession, missedReasonLabel, skipStreakNote } from "@/lib/missed-days";
import { ExerciseThumb } from "@/components/app/exercise-thumb";
import { MuscleThumb } from "@/components/app/muscle-thumb";
import { ExerciseGuideModal, toGuideExercise } from "@/components/app/exercise-guide-modal";
import { growPicture } from "@/components/app/grow-picture";
import { haptic } from "@/lib/haptics";
import { PageTop } from "@/components/ui/page-top";
import { Scale } from "@/components/ui/scale";
import { WorkoutTime } from "@/components/app/workout-time";
import { exerciseVideo } from "@/lib/exercise-media";
import { ExerciseLogCard } from "@/components/app/exercise-log-card";
import { RestTimer } from "@/components/app/rest-timer";
import { SwapSheet, useExerciseSwap } from "@/components/app/swap-sheet";
import { REGION_LABELS, regionsForExercises } from "@/lib/figure";
import { calculateStreak, roziMoment, winsForWorkout } from "@/lib/rozi";
import { describeSet, lastPerformance, setToSave } from "@/lib/logging";
import { setName } from "@/lib/pro-tracking";
import { trackingOf, usesLoad } from "@/lib/tracking";
import { explainWorkout, trainSay } from "@/lib/insights";
import { sessionForDate, useFitTrack } from "@/components/app/fit-track-provider";
import { emptyCheckIn, useWorkoutDay } from "@/components/app/use-workout-day";
import { dateLabel, describeNextDay, isIsoDate, nextTrainingDate, shortDate, todayHref, hourIn, weekdayOf } from "@/lib/dates";
import { generateWorkout, preserveManualExerciseChoices } from "@/lib/planner";
import { getExerciseDefinition } from "@/lib/templates";
import { createInitialExerciseLogs } from "@/lib/supabase-repository";
import type { CheckIn, ExerciseDefinition, ExerciseLog, ReviewDraft, WorkoutSession } from "@/lib/types";
import { createExerciseLog, createInFlightDeduper, isReviewAnswered, statusForSets, validateCheckIn, validateWorkoutSession } from "@/lib/workout-tracking";

type FlowStep = "preview" | "checkin" | "workout" | "review" | "done";

const emptyReview = (): ReviewDraft => ({ discomfort: false, discomfortNote: "", note: "" });
const dedupeWorkoutSubmission = createInFlightDeduper<boolean>();

/** The workout page for today, or for the date in `?date=YYYY-MM-DD`. */
export function TodayScreen() {
  const { currentDate, state } = useFitTrack();
  const params = useSearchParams();
  const requested = params.get("date");
  const date = isIsoDate(requested) ? requested : currentDate;
  // A new date starts a fresh check-in, logger, and review. "?step=review" (Finish on Home) opens the rating step.
  // "?extra=1" plans a workout today even though it is a rest day ("Train today anyway").
  // A workout already saved today on a rest day stays an extra day after a reload.
  const extraDay = date === currentDate && (params.get("extra") === "1" || (Boolean(sessionForDate(state, date)) && !state.profile.trainingDays.includes(weekdayOf(date))));
  return <WorkoutDayView key={`${date}${extraDay ? "-extra" : ""}`} date={date} extraDay={extraDay} startAtReview={params.get("step") === "review"} />;
}

/** One of the questions after a workout, marked when saving found it unanswered. */
function ReviewQuestion({ missing, children }: { missing: boolean; children: React.ReactNode }) {
  return <div className={`flow-question ${missing ? "missing" : ""}`}>{children}{missing && <small className="flow-missing-note">Not answered yet</small>}</div>;
}

function WorkoutDayView({ date, extraDay = false, startAtReview = false }: { date: string; extraDay?: boolean; startAtReview?: boolean }) {
  const router = useRouter();
  const { state, getState, currentDate, recordedSessions, trainerRuleSettings, planningProfile, upsertSession, savingSession, saveError, weightUnit, figure, browserClient, isDemo, yogaDays } = useFitTrack();
  const care = careOf(planningProfile, date);
  const [flowStep, setFlowStep] = useState<FlowStep>(startAtReview ? "review" : "preview");
  const [checkIn, setCheckIn] = useState<CheckIn>(emptyCheckIn);
  const [checkInEdited, setCheckInEdited] = useState(false);
  const [review, setReview] = useState<ReviewDraft>(emptyReview);
  const reviewRef = useRef<ReviewDraft>(review);
  const [formError, setFormError] = useState("");
  /** Saving found unanswered questions: they are marked until answered. */
  const [showMissing, setShowMissing] = useState(false);
  const [guideExercise, setGuideExercise] = useState<ExerciseDefinition | null>(null);
  /** The exercise being swapped for another (Swap exercise sheet). */
  const [swapping, setSwapping] = useState<ExerciseDefinition | null>(null);
  const swapExercise = useExerciseSwap(date);
  const { session: todaySession, plan } = useWorkoutDay(date, flowStep === "preview" || flowStep === "checkin" ? checkIn : undefined, checkInEdited, extraDay);
  // A future day can be looked at, not logged: workouts are saved on the day they are done.
  const isFuture = date > currentDate;
  /** True while a saved session is reopened to correct its entries. */
  const [editing, setEditing] = useState(false);
  const [sharing, setSharing] = useState<"chat" | "picture" | null>(null);
  const [skipping, setSkipping] = useState(false);
  const [rest, setRest] = useState<{ id: number; endsAt: number; total: number; exerciseName: string } | null>(null);
  // Rest timer on/off, remembered on this device.
  const [restOn, setRestOn] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => { try { if (window.localStorage.getItem("rozfit-rest-on") === "0") setRestOn(false); } catch { /* default on */ } }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  // On a phone the logger starts with one exercise on screen at a time.
  const [oneAtATime, setOneAtATime] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-width: 700px)").matches);
  const [focusIndex, setFocusIndex] = useState<number | null>(null);
  const displayReview: ReviewDraft = todaySession?.review ?? review;
  // Reopening a workout in progress goes back to the sets. The rating screen comes back only when every exercise is
  // done or skipped: a rating is saved as soon as "Finish" is opened, even if the person then went back to log more
  // (2026-12-01 fix: reopening jumped straight to the end).
  const allExercisesDone = Boolean(todaySession?.exerciseLogs.length) && (todaySession?.exerciseLogs ?? []).every((log) => log.status === "completed" || log.status === "skipped");
  const displayFlowStep = todaySession?.status === "in_progress" && (flowStep === "preview" || flowStep === "checkin") ? (todaySession.review && allExercisesDone ? "review" : "workout") : flowStep;
  const exerciseCount = todaySession?.plan.exercises.length ?? 0;
  // Until the person picks one, show the first exercise that still has sets to do.
  const firstOpenIndex = Math.max(0, (todaySession?.plan.exercises ?? []).findIndex((exercise) => {
    const status = todaySession?.exerciseLogs.find((item) => item.exerciseId === exercise.id)?.status ?? "not_started";
    return status === "not_started" || status === "partial";
  }));
  const shownIndex = Math.min(focusIndex ?? firstOpenIndex, Math.max(0, exerciseCount - 1));
  const dismissRest = useCallback(() => setRest(null), []);
  /** The first set still to do in an exercise, or -1 (all done, or skipped). */
  const openSetIn = (index: number) => {
    const log = todaySession?.exerciseLogs.find((item) => item.exerciseId === todaySession.plan.exercises[index]?.id);
    return !log || log.status === "skipped" ? -1 : log.sets.findIndex((set) => !set.completed);
  };
  // "Next": the next exercise with sets to do, then any left out earlier. Correcting a finished workout just goes down the list.
  const order = Array.from({ length: Math.max(0, exerciseCount - 1) }, (_, step) => (shownIndex + 1 + step) % exerciseCount);
  const nextIndex = editing ? (shownIndex < exerciseCount - 1 ? shownIndex + 1 : -1) : order.find((index) => openSetIn(index) >= 0) ?? -1;

  useEffect(() => { if (todaySession?.review) reviewRef.current = todaySession.review; }, [todaySession?.review]);
  // The energy question is a sheet over Train, so Train stays under it.
  const onTrain = displayFlowStep === "preview" || displayFlowStep === "checkin";
  // Each page of the workout starts at the top.
  const page = onTrain ? "preview" : displayFlowStep;
  useEffect(() => { window.scrollTo({ top: 0 }); }, [page]);
  // The main button changes under the finger (Finish set, Skip rest, Next): a second tap within 0.4 s does nothing.
  const lastTap = useRef(-1000);
  const tapOk = useCallback(() => {
    const now = performance.now();
    if (now - lastTap.current < 400) return false;
    lastTap.current = now;
    return true;
  }, []);

  function updateCheckIn(patch: Partial<CheckIn>) {
    setCheckInEdited(true);
    setCheckIn((current) => ({ ...current, ...patch }));
  }

  function openNextWorkout() {
    const next = nextTrainingDate(state.profile, currentDate);
    if (next) router.push(todayHref(next, currentDate));
  }

  function startWorkout() {
    if (isFuture) return;
    // Your own routine stays as you built it, unless the check-in reports pain or a doctor hasn't said yes yet: both mean recovery.
    const ownRoutine = todaySession?.plan.focus === "Your routine" && !checkIn.pain && care.mode !== "wait";
    const generatedForStart = todaySession?.status === "planned" && !ownRoutine
      ? generateWorkout({ date, profile: planningProfile, sessions: recordedSessions, checkIn, trainerRuleSettings, trainerRuleRevision: state.trainerRuleRevision ?? 1 })
      : null;
    const startPlan = generatedForStart && todaySession?.status === "planned"
      ? preserveManualExerciseChoices(generatedForStart, todaySession.plan, planningProfile)
      : generatedForStart ?? plan;
    if (!startPlan) return;
    if (care.needsDoctorAnswer) return; // The check-in asks for the doctor's answer first.
    const checkInErrors = validateCheckIn(checkIn);
    if (checkInErrors.length) { setFormError(checkInErrors.join(" ")); return; }
    const baseSession: WorkoutSession = todaySession ?? {
      id: state.mode === "demo" ? `demo-${date}` : crypto.randomUUID(),
      date,
      status: "in_progress",
      plan: startPlan,
      checkIn,
      exerciseLogs: [],
    };
    const session: WorkoutSession = {
      ...baseSession,
      status: "in_progress",
      plan: startPlan,
      checkIn,
      exerciseLogs: todaySession?.status === "planned" || baseSession.exerciseLogs.length === 0
        ? createInitialExerciseLogs(startPlan)
        : baseSession.exerciseLogs,
    };
    setFormError("");
    void upsertSession(session);
    setFlowStep("workout");
    void notifyWorkoutStarted(startPlan.title, date);
  }

  function updateExercise(exerciseId: string, updater: (log: ExerciseLog) => ExerciseLog) {
    const currentState = getState();
    const session = sessionForDate(currentState, date);
    if (!session) return;
    const currentLog = session.exerciseLogs.find((log) => log.exerciseId === exerciseId);
    if (!currentLog) return;
    const updatedLog = updater(currentLog);
    if (updatedLog.status !== "skipped") updatedLog.status = statusForSets(updatedLog.sets);
    const nextSession = {
      ...session,
      exerciseLogs: session.exerciseLogs.map((log) => log.exerciseId === exerciseId ? updatedLog : log),
    };
    void upsertSession(nextSession, { debounce: true });
  }

  function updateReview(patch: Partial<ReviewDraft>) {
    const currentReview = sessionForDate(getState(), date)?.review ?? reviewRef.current;
    const nextReview = { ...currentReview, ...patch };
    reviewRef.current = nextReview;
    setFormError("");
    setReview(nextReview);
    const session = sessionForDate(getState(), date);
    // Saved once all three ratings are answered: the coach must never read an answer nobody gave.
    if (isReviewAnswered(nextReview) && (session?.status === "in_progress" || session?.status === "completed")) void upsertSession({ ...session, review: nextReview }, { debounce: true });
  }

  function addSet(exerciseId: string) {
    updateExercise(exerciseId, (log) => ({ ...log, sets: [...log.sets, { plannedReps: null, actualReps: null, loadKg: null, completed: false, extra: true }] }));
  }

  function finishLogging() {
    setFormError("");
    setFlowStep("review");
  }

  /** Back to "not started": starting again builds fresh logs. */
  async function discardWorkout() {
    const session = sessionForDate(getState(), date);
    if (!session || !window.confirm("Discard this workout? The sets you ticked will be removed.")) return;
    const saved = await upsertSession({ ...session, status: "planned", exerciseLogs: [], review: undefined, completedAt: undefined });
    if (saved) { setRest(null); setFlowStep("preview"); void clearWorkoutNotification(date); }
  }

  async function submitCompletedSession(sessionDate: string, skip: boolean) {
    const session = sessionForDate(getState(), sessionDate);
    if (!session) return false;
    const answers = session.review ?? reviewRef.current;
    const answered = isReviewAnswered(answers);
    // Discomfort makes the next session lighter, and a note lives with the answers: neither may be lost by skipping.
    const keeps = answers.discomfort ? "Please answer the marked questions first. You felt discomfort, so they help keep your next session safe."
      : answers.note.trim() ? "Answer the marked questions to keep your note, or clear the note to skip." : "";
    if (!answered && (!skip || keeps)) {
      setFormError(keeps || "Answer the marked questions, or tap Skip and save.");
      setShowMissing(true);
      window.setTimeout(() => {
        const question = document.querySelector<HTMLElement>(".flow-question.missing");
        question?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
        question?.querySelector<HTMLElement>("input, button")?.focus({ preventScroll: true });
      }, 0);
      return false;
    }
    // Only a workout finished now is timed; editing a finished one keeps its time.
    const minutes = session.status === "completed" ? null : minutesSince(workoutStartedAt(sessionDate), Date.now());
    const completed = { ...session, ...(minutes ? { plan: { ...session.plan, actualMinutes: minutes } } : {}), status: "completed" as const, review: answered ? answers : undefined, completedAt: session.completedAt ?? new Date().toISOString() };
    const errors = validateWorkoutSession(completed);
    if (errors.length) { setFormError(errors.join(" ")); return false; }
    setFormError("");
    const saved = await upsertSession(completed);
    if (saved) {
      setFlowStep("done"); setEditing(false); setRest(null); void clearWorkoutNotification(sessionDate);
      // Train together: "Ravi just finished — your turn?" for buddies who haven't trained yet (today's workout only).
      if (sessionDate === currentDate && getState().profile.buddyAnchor && browserClient) void notifyBuddies(browserClient, "finished");
    }
    return saved;
  }

  function completeWorkout(skip = false) {
    const key = `${getState().profile.id}:${date}`;
    void dedupeWorkoutSubmission(key, () => submitCompletedSession(date, skip)).then((saved) => { if (saved) haptic("strong"); }).catch((error: unknown) => {
      setFormError(error instanceof Error ? error.message : "The session could not be saved. Please try again.");
    });
  }

  const preStart = !todaySession || todaySession.status === "planned";
  // "Start workout" sits in the targets card; once it's scrolled away, a small round one floats at the bottom.
  const [startInView, setStartInView] = useState(true);
  const watchStart = useCallback((button: HTMLButtonElement | null) => {
    if (!button) return;
    const observer = new IntersectionObserver(([entry]) => setStartInView(entry.isIntersecting), { rootMargin: "-70px 0px 0px 0px" });
    observer.observe(button);
    return () => observer.disconnect();
  }, []);
  // Before starting (approved Train page, 2026-12-02): everything beyond the overview opens under "See all moves".
  const [showMoves, setShowMoves] = useState(false);
  const scrollToMoves = useCallback((element: HTMLDivElement | null) => {
    element?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, []);
  const recoveryDay = plan?.sessionType === "recovery";
  const [titleMain, ...titleRest] = (plan?.title ?? "").split(" · ");
  const titleSub = titleRest.join(" · ");
  const stageLabel = plan?.stage ? `${plan.level ? `${levelTitle(plan.level)} · ` : ""}Week ${weeksWithRozfit(state.profile.trainingStartDate, date)} with RozFit · ${plan.stage}` : plan?.level && !recoveryDay ? `${levelTitle(plan.level)} level` : "";
  const openCheckIn = () => { setFormError(""); setFlowStep("checkin"); };
  const startButton = <button ref={watchStart} type="button" className="button button-primary live-next start-cta" onClick={openCheckIn}><span>Start workout</span><i><ArrowRight aria-hidden="true" /></i></button>;
  const isDone = todaySession?.status === "completed" && !editing;
  const skipped = todaySession?.status === "skipped";
  const logging = Boolean(todaySession) && !preStart && !isDone && !skipped;
  // Workout mode: while you're logging sets, the phone dock slides away (a small handle brings it back).
  const workoutMode = logging && displayFlowStep === "workout";
  // The approved live workout screen (phase 2): one exercise at a time. "Show all" falls back to the list.
  const live = workoutMode && oneAtATime;
  // Keep the current exercise's round picture in view (long workouts scroll sideways).
  useEffect(() => {
    if (live) document.querySelector(".logger-step.current")?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [live, shownIndex]);
  const toggleRest = () => { const next = !restOn; setRestOn(next); if (!next) setRest(null); try { window.localStorage.setItem("rozfit-rest-on", next ? "1" : "0"); } catch { /* remembered for this visit */ } };
  useEffect(() => {
    if (!workoutMode) return;
    document.body.classList.add("workout-mode");
    return () => document.body.classList.remove("workout-mode", "dock-peek");
  }, [workoutMode]);
  const regions = plan ? regionsForExercises(plan.exercises).slice(0, 4) : [];
  const focusExercise = plan?.exercises.find((exercise) => regionsForExercises([exercise])[0] === regions[0]) ?? plan?.exercises[0];
  const totalSets = plan?.exercises.reduce((sum, exercise) => sum + exercise.sets, 0) ?? 0;
  const setsPlanned = todaySession?.exerciseLogs.reduce((sum, log) => sum + (log.status === "skipped" ? 0 : log.sets.length), 0) ?? 0;
  const setsDone = todaySession?.exerciseLogs.reduce((sum, log) => sum + log.sets.filter((set) => set.completed).length, 0) ?? 0;
  // Keep the "workout in progress" notification current whenever you leave the app (lock the phone or switch apps),
  // so the lock screen shows your progress, when you started and when your rest ends. Only on leaving: refreshing it
  // while the app is open could pop a banner on every set.
  const workoutTitle = todaySession?.plan.title ?? "";
  const restEndsAt = rest?.endsAt ?? null;
  const restName = rest?.exerciseName ?? "";
  useEffect(() => {
    if (!workoutMode || !workoutTitle) return;
    const refresh = () => void updateWorkoutNotification({
      title: workoutTitle, startedAt: workoutStartedAt(date), setsDone, setsTotal: setsPlanned,
      rest: restEndsAt ? { endsAt: restEndsAt, exerciseName: restName } : null,
    });
    const onHide = () => { if (document.visibilityState === "hidden") refresh(); };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", refresh);
    return () => { document.removeEventListener("visibilitychange", onHide); window.removeEventListener("pagehide", refresh); };
  }, [workoutMode, workoutTitle, date, setsDone, setsPlanned, restEndsAt, restName]);
  const doneMoment = todaySession?.status === "completed"
    ? roziMoment({ streak: calculateStreak(state.profile, recordedSessions, date, yogaDays), todaySession, hour: 12, name: state.profile.displayName, wins: winsForWorkout(recordedSessions, date, state.profile.sessionsPerWeek) })
    : null;
  const doneStreak = calculateStreak(state.profile, recordedSessions, date, yogaDays).current;
  const whyLines = useMemo(() => (plan ? explainWorkout(plan, date, recordedSessions, planningProfile, currentDate) : []), [plan, date, recordedSessions, planningProfile, currentDate]);
  // What the rest page shows: the next set of this exercise, or the first one of the next.
  const upIndex = openSetIn(shownIndex) >= 0 ? shownIndex : nextIndex;
  const upNext = (() => {
    const exercise = todaySession?.plan.exercises[upIndex];
    const log = todaySession?.exerciseLogs.find((item) => item.exerciseId === exercise?.id);
    const set = openSetIn(upIndex);
    if (!exercise || !log || set < 0) return { title: "Finish and review" };
    const tracking = trackingOf(exercise);
    const saved = setToSave(log, set, lastPerformance(exercise.id, recordedSessions, date), usesLoad(tracking) && tracking.unit !== "seconds");
    const still = exerciseVideo(exercise.id, figure)?.poster;
    return {
      title: `${setName(log.sets, set)} · ${describeSet({ reps: saved.actualReps, loadKg: saved.loadKg, distanceKm: log.sets[set].distanceKm }, weightUnit, tracking.unit)}`,
      name: exercise.name,
      // eslint-disable-next-line @next/next/no-img-element -- small exercise still
      picture: still ? <img src={still} alt="" width={58} height={58} /> : <MuscleThumb exercise={exercise} />,
    };
  })();
  const saveNote = savingSession ? "Saving…" : saveError ? "Saved on this device; sync needs attention" : "Saved as you go";
  // One piece per exercise, filled by its finished sets.
  const timeline = <div className="workout-timeline" role="progressbar" aria-label="Sets completed" aria-valuemin={0} aria-valuemax={setsPlanned} aria-valuenow={Math.min(setsDone, setsPlanned)}>
              {todaySession?.plan.exercises.map((exercise, index) => {
                const log = todaySession?.exerciseLogs.find((item) => item.exerciseId === exercise.id);
                const done = log?.sets.filter((set) => set.completed).length ?? 0;
                return <i key={exercise.id} className={`${log?.status === "skipped" ? "skipped" : ""} ${index === shownIndex && oneAtATime ? "now" : ""}`}><b style={{ width: `${log?.sets.length ? Math.min(100, (done / log.sets.length) * 100) : 0}%` }} /></i>;
              })}
            </div>;

  return (
    <>
      <section className={`train ${live ? "live" : ""}`}>
        {live && todaySession && <div className="live-head">
          <div className="live-head-row">
            <Link href="/" className="icon-button" aria-label="Leave the workout (it stays saved, continue any time)"><ChevronDown aria-hidden="true" /></Link>
            <div className="live-head-text">
              <strong>{todaySession.plan.title.split(" · ")[0]}</strong>
              <span>{saveError ? saveNote : editing ? "Editing your entries" : <WorkoutTime date={date} fallback={`${date < currentDate ? `${shortDate(date)} · ` : ""}${setsDone} of ${setsPlanned} sets`} />}</span>
            </div>
            <button type="button" className="live-finish" onClick={finishLogging}>Finish</button>
          </div>
          {timeline}
        </div>}
        {rest && logging && displayFlowStep === "workout" && <RestTimer key={rest.id} endsAt={rest.endsAt} totalSeconds={rest.total} exerciseName={rest.exerciseName}
          onAdjust={(seconds) => setRest((current) => current ? { ...current, endsAt: Math.max(Date.now() + 1000, current.endsAt + seconds * 1000), total: Math.max(1, current.total + seconds) } : current)} onDismiss={dismissRest} tapOk={tapOk} next={live ? upNext : undefined} />}
        {workoutMode && !live && todaySession && <div className="workout-bar">
          <Link href="/" className="icon-button" aria-label="Leave the workout (it stays saved, continue any time)"><X aria-hidden="true" /></Link>
          <div className="workout-bar-text">
            <strong>{todaySession.plan.title}</strong>
            <span>{editing ? "Editing your entries" : <><WorkoutTime date={date} after=" · " />{date < currentDate ? `${shortDate(date)} · ` : ""}{setsDone} of {setsPlanned} sets · {saveNote}</>}</span>
            {timeline}
          </div>
          <button type="button" role="switch" aria-checked={restOn} aria-label="Rest timer" className={`icon-button workout-bar-rest ${restOn ? "on" : ""}`} onClick={toggleRest}><Timer aria-hidden="true" /></button>
        </div>}
        {!workoutMode && !isDone && displayFlowStep !== "review" && !(plan && preStart && onTrain) && <header className="train-head">
          <p>{date === currentDate ? "Today" : dateLabel(date)}</p>
          <h2>{plan?.title ?? "Rest day"}</h2>
          {stageLabel && <span className={`stage-chip ${plan?.recoveryWeek ? "light" : ""}`}>{stageLabel}</span>}
          {plan?.lightWeek && <span className="stage-chip light">{plan.ownLightWeek ? "Your lighter week" : "Lighter week from your trainer"} · fewer sets</span>}
        </header>}

        {!plan && <article className="panel train-rest">
          <Rozi mood={hourIn(state.profile.timeZone) >= 21 ? "night" : "rest"} size={150} />
          <h3>Rest is part of getting stronger</h3>
          <p>No workout is planned for this day. Your next session is {describeNextDay(state.profile, date)}.</p>
          {date === currentDate && <button className="button button-primary live-next" onClick={() => router.push("/today?extra=1")}><span>Train today anyway</span><i aria-hidden="true"><ArrowRight /></i></button>}
          <button className={`button ${date === currentDate ? "button-subtle" : "button-primary"}`} onClick={openNextWorkout}>See next session <ArrowRight aria-hidden="true" /></button>
          <button type="button" className="text-button" onClick={() => router.push("/routines")}>Or start one of your own routines</button>
        </article>}

        {plan && preStart && onTrain && <>
          <div className="train-plan">
            <PageTop back="/" title={date === currentDate ? "Today’s workout" : dateLabel(date)} className="train-top" />
            <div className="train-say"><Rozi mood={recoveryDay ? (checkIn.pain ? "care" : "stretch") : "workout"} size={72} /><p>{trainSay(plan, date, recordedSessions, currentDate, state.profile.displayName.trim().split(/\s+/)[0])}</p></div>
            <article className="panel train-focus">
              {focusExercise && <MuscleThumb exercise={focusExercise} sizes="200px" />}
              <p className="train-focus-tag">{titleSub || regions.slice(0, 2).map((region) => REGION_LABELS[region]).join(" and ") || "Recovery"}</p>
              <h2>{titleMain}</h2>
              {stageLabel && <p className="train-focus-stage">{stageLabel}</p>}
              {plan.lightWeek && <p className="train-focus-stage">{plan.ownLightWeek ? "Your lighter week" : "Lighter week from your trainer"} · fewer sets</p>}
              <dl><div><dd>{plan.durationMinutes}</dd><dt>min</dt></div><div><dd>{plan.exercises.length}</dd><dt>moves</dt></div><div><dd>{totalSets}</dd><dt>sets</dt></div></dl>
            </article>
            <CareNote ownRoutine={plan.focus === "Your routine"} />
            <div className="train-line" aria-hidden="true">{!recoveryDay && <i className="warm" />}{plan.exercises.map((exercise) => <i key={exercise.id} />)}{!recoveryDay && <i className="cool" />}</div>
            <div className="train-line-labels">
              {!recoveryDay && (isFuture ? <span>Warm-up</span> : <Link href={warmUpHref(`${plan.focus} ${plan.title}`, date)}>Warm-up<ChevronRight aria-hidden="true" /></Link>)}
              <span>About {plan.durationMinutes} min</span>
              {!recoveryDay && <span>Cool-down</span>}
            </div>
            <div className="train-pictures">
              {plan.exercises.slice(0, 5).map((exercise) => {
                const still = exerciseVideo(exercise.id, figure)?.poster;
                // eslint-disable-next-line @next/next/no-img-element -- small exercise still
                return <button key={exercise.id} type="button" aria-label={`${exercise.name}. Open guide`} onClick={(event) => growPicture(event.currentTarget, () => setGuideExercise(toGuideExercise(exercise)))}>{still ? <img src={still} alt="" width={66} height={66} /> : <MuscleThumb exercise={exercise} />}</button>;
              })}
            </div>
            <div className="train-bottom">
              <button type="button" className="train-all" aria-expanded={showMoves} aria-controls="train-moves" onClick={() => setShowMoves(!showMoves)}>{showMoves ? "Hide the moves" : plan.exercises.length === 1 ? "See the move" : `See all ${plan.exercises.length} moves`}</button>
              {isFuture ? <div className="train-cta future-note">
                <p>This workout is planned for <strong>{dateLabel(date)}</strong>. It opens for logging on that day, so it is saved on the right date.</p>
                <button className="button button-primary live-next" onClick={() => router.push(state.profile.trainingDays.includes(weekdayOf(currentDate)) ? "/today" : "/today?extra=1")}><span>Train today instead</span><i aria-hidden="true"><ArrowRight /></i></button>
              </div> : <>{startButton}{date === currentDate && <button type="button" className="text-button train-skip" onClick={() => setSkipping(true)}>Skip today</button>}</>}
            </div>
          </div>

          {showMoves && <div id="train-moves" className="train-moves" ref={scrollToMoves}>
          {regions.length > 0 && <div className="today-chips" aria-label="Targets">{regions.map((region) => <Chip key={region}>{REGION_LABELS[region]}</Chip>)}</div>}
          <p className="train-description">{plan.description}</p>

          {/* Warm up first: offered before the list and the Start button, not after them. */}
          {plan.sessionType !== "recovery" && <WarmUpCard focus={`${plan.focus} ${plan.title}`} date={date} />}

          <h3 className="train-subhead">Exercises</h3>
          <ol className="exercise-list">
            {plan.exercises.map((exercise, index) => {
              const area = regionsForExercises([exercise])[0];
              return (
                <li key={exercise.id}>
                  <button className="exercise-row" onClick={(event) => growPicture(event.currentTarget, () => setGuideExercise(toGuideExercise(exercise)))} aria-label={`${exercise.name}, ${exercise.sets} sets of ${exercise.reps}. Open guide`}>
                    <span className="exercise-num">{index + 1}</span>
                    <ExerciseThumb exercise={exercise} />
                    <span className="exercise-text"><strong>{exercise.name}</strong><small>{exercise.sets} × {exercise.reps}{area ? ` · ${REGION_LABELS[area]}` : ""}</small></span>
                    <ChevronRight aria-hidden="true" />
                  </button>
                  {!isFuture && todaySession?.status === "planned" && <button type="button" className="exercise-row-swap" aria-label={`Swap ${exercise.name} for another exercise`} onClick={() => setSwapping(exercise)}><RefreshCw aria-hidden="true" />Swap</button>}
                </li>
              );
            })}
          </ol>

          <details className="why-plan">
            <summary>Why this workout</summary>
            <ul className="why-plan-list">{whyLines.map((line) => <li key={line}>{line}</li>)}</ul>
            <details className="why-plan-notes">
              <summary>Planner notes</summary>
              <p>{plan.generationReasons.join(" ")}</p>
            </details>
            <small>Template {plan.templateVersion} · Rules {plan.ruleVersion}</small>
          </details>
          </div>}

          {!isFuture && <div className={`train-cta float ${startInView ? "" : "show"}`}><button type="button" className="button button-primary start-cta" aria-label="Start workout" onClick={openCheckIn}><Play aria-hidden="true" /></button></div>}
        </>}

        {plan && preStart && displayFlowStep === "checkin" && <CheckInSheet checkIn={checkIn} onChange={updateCheckIn} error={formError} onBegin={startWorkout} onClose={() => setFlowStep("preview")}
          note={plan.sessionType === "recovery" ? `With these answers, today is a recovery session: ${plan.exercises.map((exercise) => exercise.name).join(", ")}.` : undefined} />}

        {isDone && todaySession && doneMoment && <WorkoutCelebration key={todaySession.date} session={todaySession} setsDone={setsDone} roziMood={doneMoment.mood} />}
        {skipping && plan && <SkipTodaySheet date={date} session={todaySession} plan={plan} onClose={() => setSkipping(false)} />}
        {skipped && todaySession && <article className="panel train-rest">
          <Rozi mood="rest" size={150} />
          <h3>{date === currentDate ? "Skipping today" : "Skipped"}</h3>
          <p>{todaySession.missedReason ? `${missedReasonLabel(todaySession.missedReason.reason)}. ` : ""}{date === currentDate ? `${todaySession.plan.title.split(" · ")[0]} moves to your next training day.` : ""}{todaySession.missedReason && date === currentDate ? ` ${skipStreakNote(todaySession.missedReason.reason)}` : ""}</p>
          {date === currentDate && <button type="button" className="button button-subtle" onClick={() => void upsertSession({ ...todaySession, status: "planned", missedReason: undefined })}>Train after all <Play aria-hidden="true" /></button>}
          {canLogLate(todaySession, currentDate) && <button type="button" className="button button-primary live-next" onClick={() => void upsertSession(lateLogSession(date, todaySession.plan, todaySession.id))}><span>I did this, log it</span><i aria-hidden="true"><ArrowRight /></i></button>}
        </article>}
        {isDone && todaySession && doneMoment && <>
          <WorkoutDone session={todaySession} moment={doneMoment} streak={doneStreak} setsDone={setsDone}
            onEdit={() => { setEditing(true); setFlowStep("workout"); }} onShare={isDemo || !browserClient ? undefined : () => setSharing("chat")} onSharePicture={() => setSharing("picture")} />
          {sharing === "chat" && <ShareWorkoutSheet session={todaySession} onClose={() => setSharing(null)} />}
          {sharing === "picture" && <SharePictureSheet session={todaySession} streak={doneStreak} onClose={() => setSharing(null)} />}
        </>}

        {logging && todaySession && plan && displayFlowStep !== "review" && <article className="logger">
          {!workoutMode && <div className="logger-progress">
            <div className="logger-progress-text"><strong>{editing ? "Editing your entries" : `${setsDone} of ${setsPlanned} sets done`}</strong><span>{saveNote}</span></div>
            <div className="logger-progress-bar" role="progressbar" aria-label="Sets completed" aria-valuemin={0} aria-valuemax={setsPlanned} aria-valuenow={Math.min(setsDone, setsPlanned)}><span style={{ width: `${setsPlanned ? Math.min(100, (setsDone / setsPlanned) * 100) : 0}%` }} /></div>
          </div>}
          {/* One exercise at a time on a phone: the card already says "Exercise 1 of 5", and the toggle sits at the bottom. */}
          {!live && <div className="logger-mode">
            <span>{oneAtATime ? `Exercise ${shownIndex + 1} of ${exerciseCount}` : `${exerciseCount} exercises`}</span>
            {!workoutMode && <button type="button" role="switch" aria-checked={restOn} className="rest-switch" onClick={toggleRest}><span className={`switch ${restOn ? "on" : ""}`} aria-hidden="true" /> Rest timer</button>}
            <button type="button" className="text-button" onClick={() => setOneAtATime((value) => !value)}>{oneAtATime ? "Show all exercises" : "One at a time"}</button>
          </div>}
          {oneAtATime && <div className="logger-steps" role="tablist" aria-label="Exercises in this workout">{todaySession.plan.exercises.map((exercise, index) => {
            const status = todaySession.exerciseLogs.find((item) => item.exerciseId === exercise.id)?.status ?? "not_started";
            const still = exerciseVideo(exercise.id, figure)?.poster;
            // eslint-disable-next-line @next/next/no-img-element -- small static poster, already sized
            return <button key={exercise.id} type="button" role="tab" aria-selected={index === shownIndex} aria-label={`${exercise.name}, ${status.replaceAll("_", " ")}`} className={`logger-step ${status} ${index === shownIndex ? "current" : ""}`} onClick={() => setFocusIndex(index)}>{still ? <img src={still} alt="" width={40} height={40} /> : <MuscleThumb exercise={exercise} />}{status === "completed" ? <i className="logger-step-done"><Check aria-hidden="true" /></i> : live && <i className="logger-step-play"><Play aria-hidden="true" /></i>}</button>;
          })}</div>}
          <div className="exercise-log-list">
            {todaySession.plan.exercises.map((exercise, index) => {
              if (oneAtATime && index !== shownIndex) return null;
              const log = todaySession.exerciseLogs.find((item) => item.exerciseId === exercise.id) ?? createExerciseLog(exercise.id, exercise.sets, exercise.reps);
              return <ExerciseLogCard key={exercise.id} exercise={exercise} index={index} count={exerciseCount} hero={live} oneSet={live && !editing} resting={rest !== null} tapOk={tapOk} log={log}
                nextLabel={nextIndex >= 0 ? `Next: ${todaySession.plan.exercises[nextIndex].name}` : "Finish and review"} onNext={live ? () => { if (nextIndex >= 0) setFocusIndex(nextIndex); else finishLogging(); } : undefined}
                extraItems={[
                  ...(live ? [{ label: restOn ? "Turn rest timer off" : "Turn rest timer on", onSelect: toggleRest }, { label: "Show all exercises", onSelect: () => setOneAtATime(false) }] : []),
                  ...(todaySession.status === "in_progress" ? [{ label: "Discard workout", danger: true, onSelect: () => void discardWorkout() }] : []),
                ]} unit={weightUnit}
                substitutedForName={exercise.substitutedFor ? plan.originalExercises.find((item) => item.id === exercise.substitutedFor)?.name ?? getExerciseDefinition(exercise.substitutedFor)?.name ?? exercise.substitutedFor : undefined}
                last={lastPerformance(exercise.id, recordedSessions, date)}
                onUpdate={(updater) => updateExercise(exercise.id, updater)}
                onAddSet={() => addSet(exercise.id)}
                onOpenGuide={() => setGuideExercise(toGuideExercise(exercise))}
                onSwap={!editing && todaySession.status === "in_progress" ? () => setSwapping(exercise) : undefined}
                onSetCompleted={() => {
                  // Stay on this exercise (its last set would otherwise jump to the next one), and no rest after the very last set.
                  setFocusIndex(index);
                  const logs = sessionForDate(getState(), date)?.exerciseLogs ?? [];
                  if (live && logs.every((item) => item.status === "completed" || item.status === "skipped")) return;
                  if (!editing && date === currentDate && restOn && exercise.restSeconds > 0) setRest({ id: Date.now(), endsAt: Date.now() + exercise.restSeconds * 1000, total: exercise.restSeconds, exerciseName: exercise.name });
                }} />;
            })}
          </div>
          {/* Bottom of the logger (2026-11-25): a round "back" button and one wide primary button that names what's next,
              so the label never wraps onto two lines. "Finish workout early" stays a quiet link under them. */}
          {!live && <>
          <div className={`logger-nav ${oneAtATime && exerciseCount > 1 ? "has-prev" : ""}`}>
            {oneAtATime && exerciseCount > 1 && <button type="button" className="logger-prev" disabled={shownIndex === 0} onClick={() => setFocusIndex(shownIndex - 1)} aria-label="Previous exercise"><ArrowLeft aria-hidden="true" /></button>}
            {oneAtATime && shownIndex < exerciseCount - 1
              ? <button type="button" className="button button-primary logger-next" onClick={() => setFocusIndex(shownIndex + 1)}>
                <span className="logger-next-text"><small>Next</small><strong>{todaySession?.plan.exercises[shownIndex + 1]?.name ?? "Next exercise"}</strong></span>
                <ArrowRight aria-hidden="true" />
              </button>
              : <button type="button" className="button button-primary logger-next" onClick={finishLogging}>
                <span className="logger-next-text"><small>All done?</small><strong>Finish and review</strong></span>
                <ArrowRight aria-hidden="true" />
              </button>}
          </div>
          {oneAtATime && <div className="logger-foot">
            {shownIndex < exerciseCount - 1 && <button type="button" className="text-button logger-finish-early" onClick={finishLogging}>Finish workout early</button>}
          </div>}
          </>}
        </article>}

        {logging && todaySession && displayFlowStep === "review" && <article className="flow-review">
          <PageTop back={() => setFlowStep("workout")} title="How did that feel?" sub={date === currentDate ? undefined : dateLabel(date)} className="train-top" />
          <ReviewQuestion missing={showMissing && displayReview.effort === undefined}><RoziEffort value={displayReview.effort} onChange={(effort) => updateReview({ effort })} /></ReviewQuestion>
          <ReviewQuestion missing={showMissing && displayReview.mood === undefined}><div className="scale"><span className="scale-label">Compared with what you expected</span><div className="flow-options">{(["better", "same", "tougher"] as const).map((mood) => <button key={mood} type="button" className={displayReview.mood === mood ? "selected" : ""} aria-pressed={displayReview.mood === mood} onClick={() => updateReview({ mood })}>{mood === "better" ? "A little better" : mood === "same" ? "About the same" : "A bit tougher"}</button>)}</div></div></ReviewQuestion>
          <ReviewQuestion missing={showMissing && displayReview.energyAfter === undefined}><Scale label="Your energy now" low="Drained" high="Great" value={displayReview.energyAfter} onChange={(energyAfter) => updateReview({ energyAfter })} /></ReviewQuestion>
          <label className="flow-check"><input type="checkbox" checked={displayReview.discomfort} onChange={(event) => updateReview({ discomfort: event.target.checked })} /><span><strong>I felt discomfort</strong><small>Your next session will be lighter</small></span></label>
          {displayReview.discomfort && <label className="field-label">What happened?<textarea maxLength={1000} rows={2} placeholder="Optional details" value={displayReview.discomfortNote} onChange={(event) => updateReview({ discomfortNote: event.target.value })} /></label>}
          {/* Opens by itself when a note is already there. */}
          <details className="progress-more flow-add-note" ref={(node) => { if (node && displayReview.note) node.open = true; }}>
            <summary>+ Add a note</summary>
            <label className="field-label">Anything to remember next time?<textarea maxLength={2000} rows={2} placeholder="Optional" value={displayReview.note} onChange={(event) => updateReview({ note: event.target.value })} /></label>
          </details>
          <div className="flow-save">
            {formError && <p role="alert" className="form-error">{formError}</p>}
            <button type="button" className="button button-primary live-next" disabled={savingSession} onClick={() => completeWorkout()}><span>{savingSession ? "Saving…" : "Save my session"}</span><i aria-hidden="true"><Check /></i></button>
            {!isReviewAnswered(displayReview) && <button type="button" className="text-button" disabled={savingSession} onClick={() => completeWorkout(true)}>Skip and save</button>}
          </div>
        </article>}
      </section>
      {swapping && <SwapSheet exercise={swapping} workoutExercises={(todaySession && todaySession.status !== "planned" ? todaySession.plan : plan)?.exercises ?? []}
        onPick={(replacement) => { if (swapExercise(swapping.id, replacement.id, plan)) setSwapping(null); }} onClose={() => setSwapping(null)} />}
      {guideExercise && <ExerciseGuideModal exercise={guideExercise} workout={{ date, session: todaySession, plan }} onOpen={(exercise) => setGuideExercise(toGuideExercise(exercise))} onClose={() => setGuideExercise(null)} />}
    </>
  );
}
