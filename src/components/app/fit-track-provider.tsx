"use client";

import { noticeDuration } from "@/lib/notice";
import { checkLevelChange, type LevelChange } from "@/lib/levels";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { accountPastDays, saveAccountDays, withPastDays } from "@/lib/training-days";
import { clearDemoState, createDemoState, localTimeZone, readDemoState, todayInTimeZone, writeDemoState } from "@/lib/demo-data";
import { withDeadliftScope } from "@/lib/deadlifts";
import { isDeadliftVariation } from "@/lib/exercise-library";
import { careFromSnapshot, careOf, careSnapshot, saveCare, subscribeCare, type CareAnswers } from "@/lib/care";
import { clearPendingSession, readPendingSessions, writePendingSession } from "@/lib/pending-sessions";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { computeFriendStats } from "@/lib/friends";
import { publishFriendStats } from "@/lib/friends-repository";
import { releasePush } from "@/lib/push-client";
import { loadCloudState, saveCloudBodyWeightEntry, saveCloudMissedDay, saveCloudProfile, saveCloudSession } from "@/lib/supabase-repository";
import { DEFAULT_TRAINER_RULE_SETTINGS, profileWithTrainerEquipment } from "@/lib/trainer-rules";
import { figureFor, isFigureChoice, type FigureChoice } from "@/lib/figure";
import type { WeightUnit } from "@/lib/logging";
import type { FitTrackState, Profile, TrainerRuleSettings, WorkoutSession } from "@/lib/types";
import { validateWorkoutSession } from "@/lib/workout-tracking";
import { requestAccountDeletion } from "@/lib/account-deletion";
import { clearSyncedYoga, clearYogaDevice, deviceYogaFor, localYogaLog, markFlowDone, markFlowSynced, mergeYogaLogs, type YogaEntry } from "@/lib/yoga";
import { syncYogaToAccount } from "@/lib/yoga-sync";
import { loadYogaLog, saveYogaSession } from "@/lib/yoga-repository";
import { shiftDate } from "@/lib/dates";

const SESSION_SAVE_DELAY_MS = 800;
const WEIGHT_UNIT_KEY = "fittrack-weight-unit";
const THEME_KEY = "fittrack-theme";
const FIGURE_KEY = "fittrack-figure";
/** Liquid glass, light or dark. "auto" follows the phone's light/dark setting. */
export type Theme = "light" | "dark" | "auto";

function isTheme(value: string | null): value is Theme {
  return value === "light" || value === "dark" || value === "auto";
}

/** Puts the chosen look on the page. */
function applyTheme(theme: Theme) {
  const dark = theme === "dark" || (theme === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  if (dark) document.documentElement.dataset.theme = "dark";
  else delete document.documentElement.dataset.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0b0f12" : "#f3f2ee");
}

interface FitTrackContextValue {
  state: FitTrackState;
  /** The latest state, for handlers that run after an await or several quick edits. */
  getState: () => FitTrackState;
  updateState: (next: FitTrackState) => void;
  ready: boolean;
  isDemo: boolean;
  accountLoading: boolean;
  /** True once we know whether someone is signed in on this device. */
  authChecked: boolean;
  browserClient: SupabaseClient | null;
  /** Today's date in the profile's time zone. */
  currentDate: string;
  trainerRuleSettings: TrainerRuleSettings;
  /** The profile plans are made from: with the trainer's equipment and this phone's health answers. Never saved or sent. */
  planningProfile: Profile;
  /** This phone's health and gentle-plan answers (care.ts). */
  care: CareAnswers;
  setCare: (patch: CareAnswers) => void;
  /** Saved sessions, without built-in demonstration fixtures. */
  recordedSessions: WorkoutSession[];
  notice: string;
  setNotice: (message: string) => void;
  saveError: string;
  savingSession: boolean;
  retryPendingSessions: () => void;
  upsertSession: (session: WorkoutSession, options?: { debounce?: boolean }) => Promise<boolean>;
  /** Saves skipped sessions with a reason for missed days. Resolves false if the account could not be updated. */
  recordMissedDays: (sessions: WorkoutSession[]) => Promise<boolean>;
  updateProfile: (patch: Partial<Profile>, options?: { quiet?: boolean }) => void;
  /** Saves the answers from the welcome steps and opens the app. */
  completeOnboarding: (patch: Partial<Profile>, startingWeightKg?: number) => void;
  /** Saves the welcome answers on this device without leaving the welcome steps, so signing in carries them into the new account. */
  stageOnboarding: (patch: Partial<Profile>, startingWeightKg?: number) => void;
  signOut: () => Promise<void>;
  /** Deletes the signed-in account; resolves to an error message, or null once it's gone (the app then reloads). */
  deleteAccount: () => Promise<string | null>;
  refreshTrainerClients: () => Promise<void>;
  /** How weights are shown and typed on this device. They are always stored in kilograms. */
  weightUnit: WeightUnit;
  setWeightUnit: (unit: WeightUnit) => void;
  /** Midnight green (dark), Liquid glass (light), or automatic; remembered on this device. */
  theme: Theme;
  setTheme: (theme: Theme) => void;
  /** Which body drawing to show, remembered on this device. */
  figure: FigureChoice;
  /** What the person picked themselves, or null (skipped): then `figure` is worked out by figureFor. */
  figureChoice: FigureChoice | null;
  setFigure: (figure: FigureChoice) => void;
  /** Dates with a finished yoga flow (this device + the account). They count toward the streak. */
  yogaDays: string[];
  /** Every finished yoga flow (this device + account). */
  yogaLog: YogaEntry[];
  /** Saves a finished flow on this device and, when signed in, to the account. */
  /** Saves a finished flow; resolves true once it is in the account (so it can be posted). */
  recordYoga: (flowId: string, minutes: number, date: string) => Promise<boolean>;
  /** A level change made by itself today (shown once as a Rozi pop-up). */
  levelChange: LevelChange | null;
  dismissLevelChange: () => void;
  /** A finished workout is celebrating (or about to): a level change waits for it. */
  celebrating: boolean;
  setCelebrating: (on: boolean) => void;
}

const FitTrackContext = createContext<FitTrackContextValue | null>(null);

export function useFitTrack(): FitTrackContextValue {
  const value = useContext(FitTrackContext);
  if (!value) throw new Error("useFitTrack must be used inside FitTrackProvider.");
  return value;
}

export function sessionForDate(state: FitTrackState, date: string): WorkoutSession | undefined {
  return state.sessions.find((session) => session.date === date);
}

/** Real workouts logged in demo mode that are complete enough to keep when the person signs in. */
function sessionsToCarryIntoAccount(sessions: WorkoutSession[]): WorkoutSession[] {
  return sessions.filter((session) => !session.sampleData
    && (session.status === "completed" || session.status === "in_progress")
    && !session.plan.exercises.some((exercise) => isDeadliftVariation(exercise))
    && validateWorkoutSession(session).length === 0);
}

export function FitTrackProvider({ children }: { children: React.ReactNode }) {
  const browserClient = useMemo(() => getSupabaseBrowserClient(), []);
  const [state, setState] = useState<FitTrackState>(() => createDemoState());
  const [ready, setReady] = useState(false);
  const [accountLoading, setAccountLoading] = useState(false);
  const [authChecked, setAuthChecked] = useState(() => getSupabaseBrowserClient() === null);
  const [notice, setNotice] = useState("");
  // Information messages close by themselves (about 4–10 s, longer for longer text); errors (saveError) stay until handled.
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), noticeDuration(notice));
    return () => window.clearTimeout(timer);
  }, [notice]);
  const [saveError, setSaveError] = useState("");
  const [savingSession, setSavingSession] = useState(false);
  const [pendingSessions, setPendingSessions] = useState<WorkoutSession[]>([]);
  const [weightUnit, setWeightUnitState] = useState<WeightUnit>("kg");
  // Dark premium is the default look (docs/DESIGN.md §2); light stays in Settings → Appearance.
  const [theme, setThemeState] = useState<Theme>("dark");
  const [figureChoice, setFigureChoice] = useState<FigureChoice | null>(null);
  const stateRef = useRef(state);
  const sessionSaveQueue = useRef<Promise<void>>(Promise.resolve());
  const pendingSessionWrites = useRef(0);
  const profileSaveTimer = useRef<number | null>(null);
  /** Cloud writes waiting for a pause in typing, keyed by workout date. */
  const delayedCloudWrites = useRef(new Map<string, { timer: number; run: () => void; waiters: Array<(saved: boolean) => void> }>());
  /** The account whose data is loaded or loading, so repeated auth events never reload over unsaved edits. */
  const accountInView = useRef<string | null>(null);

  const currentDate = todayInTimeZone(state.profile.timeZone);
  const trainerRuleSettings = state.trainerRuleSettings ?? DEFAULT_TRAINER_RULE_SETTINGS;
  const careText = useSyncExternalStore(subscribeCare, careSnapshot, () => "");
  const careAccount = state.mode === "supabase" ? state.profile.id : null;
  const savedCare = useMemo(() => careFromSnapshot(careText, careAccount), [careText, careAccount]);
  const figure = figureFor(figureChoice, state.profile.sex, savedCare.pregnant);
  const care = useMemo(() => {
    const { pregnant, ...answers } = savedCare;
    return pregnant && figure !== "male" ? { ...answers, pregnant } : answers;
  }, [savedCare, figure]);
  const setCare = useCallback((patch: CareAnswers) => saveCare(patch, careAccount), [careAccount]);
  const planningProfile = useMemo(() => ({ ...profileWithTrainerEquipment(state.profile, trainerRuleSettings), care }), [state.profile, trainerRuleSettings, care]);
  const recordedSessions = useMemo(() => state.sessions.filter((session) => !session.sampleData), [state.sessions]);

  useEffect(() => {
    let cancelled = false;
    const localState = readDemoState() ?? createDemoState();
    const hydrateTimer = window.setTimeout(() => {
      if (cancelled) return;
      // The ref is updated here, not in a later effect: page components save from their own effects in
      // the same render, and must never see (and write back) the placeholder state from before loading.
      if (stateRef.current.mode !== "supabase") {
        stateRef.current = localState;
        setState(localState);
      }
      try { if (window.localStorage.getItem(WEIGHT_UNIT_KEY) === "lb") setWeightUnitState("lb"); } catch { /* Kilograms remain the default. */ }
      // The page already shows the saved theme (set before first paint in app/layout.tsx).
      try {
        const saved = window.localStorage.getItem(THEME_KEY);
        // Older choices ("pastel", the purple "light" glass) now show the light glass look.
        if (isTheme(saved)) setThemeState(saved);
        const savedFigure = window.localStorage.getItem(FIGURE_KEY);
        if (isFigureChoice(savedFigure)) setFigureChoice(savedFigure);
      } catch { /* Dark glass remains the default. */ }
      writeDemoState(localState);
      setReady(true);
    }, 0);
    return () => { cancelled = true; window.clearTimeout(hydrateTimer); };
  }, []);

  useEffect(() => { stateRef.current = state; }, [state]);

  useEffect(() => () => {
    if (profileSaveTimer.current !== null) window.clearTimeout(profileSaveTimer.current);
  }, []);

  const getState = useCallback(() => stateRef.current, []);

  const updateState = useCallback((changed: FitTrackState) => {
    // The barbell deadlifts open once enough light ones are logged (deadlifts.ts).
    const today = todayInTimeZone(changed.profile.timeZone);
    const before = stateRef.current;
    // Setup choosing the first days is not a change of plan.
    const planned = before.onboarded && changed.onboarded && before.profile.id === changed.profile.id ? withPastDays(before.profile, changed.profile, today) : changed.profile;
    if (planned !== changed.profile && changed.mode === "supabase") saveAccountDays(planned);
    const profile = withDeadliftScope(planned, changed.sessions, today);
    const next = profile === changed.profile ? changed : { ...changed, profile };
    stateRef.current = next;
    setState(next);
    if (next.mode === "demo") writeDemoState(next);
  }, []);

  const writeCloudSession = useCallback((userId: string, session: WorkoutSession): Promise<boolean> => {
    if (!browserClient) return Promise.resolve(false);
    pendingSessionWrites.current += 1;
    setSavingSession(true);
    setSaveError("");
    const write = sessionSaveQueue.current.catch(() => undefined).then(async () => {
      const saved = await saveCloudSession(browserClient, userId, session);
      const latest = stateRef.current;
      if (latest.profile.id === userId) {
        const updated = { ...latest, sessions: latest.sessions.map((item) => item.date === session.date ? { ...item, id: saved.id } : item) };
        stateRef.current = updated;
        setState(updated);
      }
      // A newer edit for this date may already be waiting; its device draft must survive until it is saved.
      if (!delayedCloudWrites.current.has(session.date)) clearPendingSession(userId, session.date);
      setPendingSessions((items) => items.filter((item) => item.date !== session.date));
      if (session.status === "completed") setNotice("Workout saved to your RozFit account.");
      return true;
    }).catch((error: unknown) => {
      writePendingSession(userId, session);
      setPendingSessions(readPendingSessions(userId));
      setSaveError(error instanceof Error ? error.message : "RozFit could not sync this session. Retry when you’re back online.");
      return false;
    }).finally(() => {
      pendingSessionWrites.current = Math.max(0, pendingSessionWrites.current - 1);
      if (pendingSessionWrites.current === 0) setSavingSession(false);
    });
    sessionSaveQueue.current = write.then(() => undefined);
    return write;
  }, [browserClient]);

  /**
   * Updates the session on screen at once. Cloud saves marked `debounce` wait for a short pause in typing,
   * so one logged set is one save instead of one per keystroke; a device draft covers the gap.
   */
  const upsertSession = useCallback((session: WorkoutSession, options: { debounce?: boolean } = {}): Promise<boolean> => {
    const current = stateRef.current;
    const next = { ...current, sessions: [...current.sessions.filter((item) => item.date !== session.date), session].sort((a, b) => a.date.localeCompare(b.date)) };
    updateState(next);
    if (next.mode !== "supabase" || !browserClient) return Promise.resolve(true);
    const userId = next.profile.id;
    writePendingSession(userId, session);
    const waiting = delayedCloudWrites.current.get(session.date);
    if (waiting) window.clearTimeout(waiting.timer);
    const waiters = waiting?.waiters ?? [];
    return new Promise<boolean>((resolve) => {
      waiters.push(resolve);
      const run = () => {
        delayedCloudWrites.current.delete(session.date);
        void writeCloudSession(userId, session).then((saved) => waiters.forEach((done) => done(saved)));
      };
      if (options.debounce) delayedCloudWrites.current.set(session.date, { timer: window.setTimeout(run, SESSION_SAVE_DELAY_MS), run, waiters });
      else run();
    });
  }, [updateState, browserClient, writeCloudSession]);

  const flushDelayedCloudWrites = useCallback(() => {
    for (const waiting of [...delayedCloudWrites.current.values()]) {
      window.clearTimeout(waiting.timer);
      waiting.run();
    }
  }, []);

  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") flushDelayedCloudWrites(); };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flushDelayedCloudWrites);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flushDelayedCloudWrites);
      flushDelayedCloudWrites();
    };
  }, [flushDelayedCloudWrites]);

  // Yoga uploads run one at a time (sign-in sync, each finished flow, the last sync at sign-out), so the same flow is
  // never sent twice by two of them at once.
  const yogaQueue = useRef<Promise<unknown>>(Promise.resolve());
  const queueYoga = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const run = yogaQueue.current.then(task, task);
    yogaQueue.current = run.catch(() => undefined);
    return run;
  }, []);

  const loadAccount = useCallback(async (user: User) => {
    if (!browserClient || accountInView.current === user.id) return;
    accountInView.current = user.id;
    setAccountLoading(true);
    try {
      const local = readDemoState();
      const carried = sessionsToCarryIntoAccount(local?.sessions ?? []);
      const cloud = await loadCloudState(browserClient, user, {
        profile: local?.profile,
        earliestSessionDate: carried.map((session) => session.date).sort()[0],
        onboarded: local?.onboarded === true,
      });
      if (accountInView.current !== user.id) return;
      const drafts = readPendingSessions(user.id);
      const sessions = [...cloud.sessions];
      for (const draft of drafts) {
        const index = sessions.findIndex((item) => item.date === draft.date);
        if (index >= 0) sessions[index] = draft;
        else sessions.push(draft);
      }
      // Workouts logged on this device before signing in move into the account, unless that date is already saved there.
      const imported = carried.filter((session) => !sessions.some((item) => item.date === session.date && item.status !== "planned"));
      // Before setup the days are only the defaults: remembering them would invent an old plan.
      const profile = cloud.onboarded ? { ...cloud.profile, pastTrainingDays: accountPastDays(cloud.profile, todayInTimeZone(cloud.profile.timeZone), local?.profile) } : cloud.profile;
      if (cloud.onboarded) saveAccountDays(profile);
      const merged = { ...cloud, profile, sessions: sessions.sort((a, b) => a.date.localeCompare(b.date)) };
      stateRef.current = merged;
      setState(merged);
      for (const session of [...drafts, ...imported]) void upsertSession(session);
      // Weights saved on this device before signing in (for example the starting weight from Get started) move in too.
      const newWeights = (local?.bodyWeightEntries ?? []).filter((entry) => !merged.bodyWeightEntries.some((item) => item.measuredOn === entry.measuredOn));
      if (newWeights.length) {
        const savedWeights = await Promise.all(newWeights.map((entry) => saveCloudBodyWeightEntry(browserClient, user.id, entry).catch(() => null)));
        const added = savedWeights.filter((entry): entry is NonNullable<typeof entry> => entry !== null);
        if (added.length && accountInView.current === user.id) {
          const latest = { ...stateRef.current, bodyWeightEntries: [...stateRef.current.bodyWeightEntries, ...added].sort((a, b) => a.measuredOn.localeCompare(b.measuredOn)) };
          stateRef.current = latest;
          setState(latest);
        }
      }
      if (local && carried.length) writeDemoState({ ...local, sessions: local.sessions.filter((session) => !carried.includes(session)) });
      // Yoga flows and "touch your toes?" answers from this phone move in too (2026-11-30; yoga-sync.ts).
      void queueYoga(() => syncYogaToAccount(browserClient, user.id)).catch(() => false);
      if (imported.length) setNotice(`${imported.length} ${imported.length === 1 ? "workout" : "workouts"} logged on this device ${imported.length === 1 ? "was" : "were"} added to your account.`);
    } catch (error) {
      if (accountInView.current === user.id) accountInView.current = null;
      setNotice(error instanceof Error ? error.message : "Could not load your saved profile yet.");
    } finally {
      setAccountLoading(false);
    }
  }, [browserClient, upsertSession, queueYoga]);

  useEffect(() => {
    if (!browserClient) return;
    void browserClient.auth.getUser().then(({ data }) => { if (data.user) void loadAccount(data.user); })
      .catch(() => undefined).finally(() => setAuthChecked(true));
    const { data: listener } = browserClient.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        accountInView.current = null;
        const local = readDemoState() ?? createDemoState();
        stateRef.current = local;
        setState(local);
        return;
      }
      // Token refreshes and tab refocus repeat SIGNED_IN for the same person; only a new account loads data.
      const user = session?.user;
      if (user && (event === "SIGNED_IN" || event === "INITIAL_SESSION")) window.setTimeout(() => void loadAccount(user), 0);
    });
    return () => listener.subscription.unsubscribe();
  }, [browserClient, loadAccount]);

  useEffect(() => {
    const callbackStatus = new URLSearchParams(window.location.search).get("auth");
    if (callbackStatus !== "error") return;
    window.history.replaceState({}, "", window.location.pathname);
    const timer = window.setTimeout(() => setNotice("The sign-in link could not be completed. Request a new link and try again."), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const refreshTrainerClients = useCallback(async () => {
    if (!browserClient) throw new Error("Supabase is not connected.");
    const { data, error } = await browserClient.auth.getUser();
    if (error) throw error;
    if (!data.user || data.user.id !== stateRef.current.profile.id) throw new Error("Your sign-in has expired. Please sign in again.");
    // Trainer status comes from Trainer mode (it can change while the app is open), so it's refreshed too.
    const refreshed = await loadCloudState(browserClient, data.user);
    setState((current) => {
      const next = { ...current, profile: { ...current.profile, trainerRole: refreshed.profile.trainerRole }, trainerClients: refreshed.trainerClients };
      stateRef.current = next;
      return next;
    });
  }, [browserClient]);

  const updateProfile = useCallback((patch: Partial<Profile>, options: { quiet?: boolean } = {}) => {
    const current = stateRef.current;
    const profile = { ...current.profile, ...patch };
    const next = { ...current, profile };
    updateState(next);
    if (next.mode === "supabase" && browserClient) {
      if (profileSaveTimer.current !== null) window.clearTimeout(profileSaveTimer.current);
      profileSaveTimer.current = window.setTimeout(async () => {
        try {
          await saveCloudProfile(browserClient, profile);
          if (!options.quiet) setNotice("Profile settings saved.");
        } catch (error) {
          setNotice(error instanceof Error ? error.message : "Profile could not be saved.");
        }
      }, 400);
    }
  }, [browserClient, updateState]);

  const completeOnboarding = useCallback((patch: Partial<Profile>, startingWeightKg?: number) => {
    const current = stateRef.current;
    const hasHistory = current.sessions.some((session) => !session.sampleData && session.status !== "planned");
    // Day one of training is the day the plan is set up, unless workouts were already logged.
    const profile = { ...current.profile, ...patch, ...(hasHistory ? {} : { trainingStartDate: patch.trainingStartDate ?? todayInTimeZone(current.profile.timeZone) }) };
    const today = todayInTimeZone(profile.timeZone);
    const entry = startingWeightKg ? { id: `weight-${profile.id}-${today}`, measuredOn: today, weightKg: startingWeightKg } : null;
    const bodyWeightEntries = entry ? [...current.bodyWeightEntries.filter((item) => item.measuredOn !== today), entry] : current.bodyWeightEntries;
    updateState({ ...current, profile, bodyWeightEntries, onboarded: true });
    if (current.mode === "supabase" && browserClient) {
      void saveCloudProfile(browserClient, profile).catch((error: unknown) => {
        setNotice(error instanceof Error ? error.message : "Your profile could not be saved yet.");
      });
      if (entry) void saveCloudBodyWeightEntry(browserClient, profile.id, entry).catch(() => undefined);
    }
  }, [browserClient, updateState]);

  const stageOnboarding = useCallback((patch: Partial<Profile>, startingWeightKg?: number) => {
    const current = stateRef.current;
    if (current.mode !== "demo") return;
    const hasHistory = current.sessions.some((session) => !session.sampleData && session.status !== "planned");
    const profile = { ...current.profile, ...patch, ...(hasHistory ? {} : { trainingStartDate: patch.trainingStartDate ?? todayInTimeZone(current.profile.timeZone) }) };
    const today = todayInTimeZone(profile.timeZone);
    const bodyWeightEntries = startingWeightKg
      ? [...current.bodyWeightEntries.filter((item) => item.measuredOn !== today), { id: `weight-local-${today}`, measuredOn: today, weightKg: startingWeightKg }]
      : current.bodyWeightEntries;
    writeDemoState({ ...current, profile, bodyWeightEntries, onboarded: true });
  }, []);

  const signOut = useCallback(async () => {
    if (!browserClient) return;
    flushDelayedCloudWrites();
    await sessionSaveQueue.current.catch(() => undefined);
    // Yoga on this phone is cleared only once it is all in the account; offline, sign-out still finishes (after 4 s)
    // and the phone keeps its copy, marked as this person's (yoga-sync.ts).
    const yogaSafe = await Promise.race([
      queueYoga(() => syncYogaToAccount(browserClient, stateRef.current.profile.id)).catch(() => false),
      new Promise<boolean>((resolve) => window.setTimeout(() => resolve(false), 4000)),
    ]);
    if (yogaSafe) clearSyncedYoga();
    // Unlink this phone from the account first, so a signed-out account never sends it reminders.
    await releasePush(browserClient, stateRef.current.profile.id).catch(() => undefined);
    await browserClient.auth.signOut();
    // Signing out leaves nothing of the account on this device (2026-11-26): the local copy was already moved into the
    // account at sign-in, so it's cleared and the app reopens on the welcome screen with the sign-in form showing.
    clearDemoState();
    window.location.replace("/?signin=1");
  }, [browserClient, flushDelayedCloudWrites, queueYoga]);

  /** Deletes the signed-in account and everything in it (app/api/account/delete), then leaves like signing out. */
  const deleteAccount = useCallback(async (): Promise<string | null> => {
    if (!browserClient) return "Sign in first.";
    const { data } = await browserClient.auth.getSession();
    const problem = await requestAccountDeletion(data.session?.access_token);
    if (problem) return problem;
    await releasePush(browserClient, stateRef.current.profile.id).catch(() => undefined);
    await browserClient.auth.signOut({ scope: "local" }).catch(() => undefined);
    clearDemoState();
    // The account is gone, so this phone's yoga goes too. Not at sign-out: flows and check-ins made before signing in
    // live only on the phone (sign-in moves workouts and weights, not these).
    clearYogaDevice(true);
    window.location.replace("/?signin=1");
    return null;
  }, [browserClient]);

  const retryPendingSessions = useCallback(() => {
    for (const session of pendingSessions) void upsertSession(session);
  }, [pendingSessions, upsertSession]);

  const setWeightUnit = useCallback((unit: WeightUnit) => {
    setWeightUnitState(unit);
    try { window.localStorage.setItem(WEIGHT_UNIT_KEY, unit); } catch { /* The choice still applies until the page closes. */ }
  }, []);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    applyTheme(next);
    try { window.localStorage.setItem(THEME_KEY, next); } catch { /* The choice still applies until the page closes. */ }
  }, []);

  // "Match phone" follows the phone when it switches between light and dark.
  useEffect(() => {
    if (theme !== "auto") return;
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const follow = () => applyTheme("auto");
    query.addEventListener("change", follow);
    return () => query.removeEventListener("change", follow);
  }, [theme]);

  const setFigure = useCallback((next: FigureChoice) => {
    setFigureChoice(next);
    try { window.localStorage.setItem(FIGURE_KEY, next); } catch { /* The choice still applies until the page closes. */ }
  }, []);

  // Sessions that could not sync while offline are sent again as soon as the connection returns.
  useEffect(() => {
    window.addEventListener("online", retryPendingSessions);
    return () => window.removeEventListener("online", retryPendingSessions);
  }, [retryPendingSessions]);

  // Dates and reminder times follow the phone: if the person travels or moves, the time zone updates quietly.
  useEffect(() => {
    if (!ready || accountLoading || !state.onboarded) return;
    const zone = localTimeZone();
    if (!zone || zone === state.profile.timeZone) return;
    const timer = window.setTimeout(() => updateProfile({ timeZone: zone }, { quiet: true }), 0);
    return () => window.clearTimeout(timer);
  }, [ready, accountLoading, state.onboarded, state.profile.timeZone, updateProfile]);

  // The gentle plan's four weeks count from the first day it applied (or was kept). Signing in makes the answers that account's.
  useEffect(() => {
    if (!ready || accountLoading || !state.onboarded) return;
    if (careOf(planningProfile, currentDate).automatic && !care.gentleSince) setCare({ gentleSince: currentDate });
    else if (careAccount && careText && !careText.includes('"owner"')) setCare({});
  }, [ready, accountLoading, state.onboarded, planningProfile, currentDate, care, careAccount, careText, setCare]);

  // Levels move by themselves: up after steady, pain-free training; down one after a 6-week break.
  const [levelChange, setLevelChange] = useState<LevelChange | null>(null);
  const dismissLevelChange = useCallback(() => setLevelChange(null), []);
  const [celebrating, setCelebrating] = useState(false);
  useEffect(() => {
    if (!ready || accountLoading || !state.onboarded) return;
    const change = checkLevelChange(state.profile, recordedSessions, currentDate);
    if (!change) return;
    // Applied just after render, once the workouts on screen are settled.
    const timer = window.setTimeout(() => {
      updateProfile({ experience: change.to, levelSince: currentDate });
      setLevelChange(change);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [ready, accountLoading, state.onboarded, state.profile, recordedSessions, currentDate, updateProfile]);

  // Yoga (2026-11-26; full log since Phase 3, 2026-11-30): this device's finished flows, plus the account's when signed
  // in (last ~13 months). yogaDays (the dates) feed the streak; the log feeds the challenge, stats and badges.
  const [yogaLog, setYogaLog] = useState<YogaEntry[]>([]);
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    // Another account's leftovers on this phone are never shown here (see deviceYogaFor).
    // Signed in, phone copies the account already confirmed come from the account instead (so a flow deleted there,
    // even from another phone, stays deleted here too).
    const signedIn = state.mode === "supabase";
    const local = signedIn && !deviceYogaFor(state.profile.id) ? [] : localYogaLog().filter((item) => !signedIn || !item.synced);
    const timer = window.setTimeout(() => setYogaLog(local), 0);
    if (state.mode === "supabase" && browserClient) {
      void loadYogaLog(browserClient, shiftDate(currentDate, -400))
        .then((remote) => { if (!cancelled) setYogaLog(mergeYogaLogs(local, remote)); })
        .catch(() => undefined);
    }
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [ready, state.mode, state.profile.id, browserClient, currentDate]);
  const yogaDays = useMemo(() => [...new Set(yogaLog.map((item) => item.date))].sort(), [yogaLog]);

  const recordYoga = useCallback(async (flowId: string, minutes: number, date: string) => {
    const signedIn = stateRef.current.mode === "supabase" && Boolean(browserClient);
    // The phone keeps a copy only when its yoga belongs to whoever is signed in (or nobody is): never under another
    // account's owner note, or it would later be uploaded into that account.
    const keepOnPhone = !signedIn || deviceYogaFor(stateRef.current.profile.id);
    if (keepOnPhone) markFlowDone(flowId, minutes, date);
    setYogaLog((log) => [...log, { date, flowId, minutes }]);
    if (!signedIn || !browserClient) return false;
    try {
      await queueYoga(() => saveYogaSession(browserClient, { flowId, minutes, date }));
      if (keepOnPhone) markFlowSynced(flowId, minutes, date);
      return true;
    } catch {
      setNotice(keepOnPhone ? "Saved on this phone, but it didn’t reach your account. Check your connection." : "That flow didn’t save. Check your connection and try again.");
      return false;
    }
  }, [browserClient, queueYoga]);

  // Share a small summary (streak, workouts this week, recent workout dates) with friends. Signed-in accounts only.
  const publishedStats = useRef("");
  useEffect(() => {
    if (!ready || state.mode !== "supabase" || !browserClient || !state.profile.id) return;
    const stats = computeFriendStats(state.profile, recordedSessions, currentDate, yogaDays);
    const key = JSON.stringify(stats);
    if (key === publishedStats.current) return;
    const timer = window.setTimeout(() => {
      publishFriendStats(browserClient, stats).then(() => { publishedStats.current = key; }).catch(() => undefined);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [ready, state.mode, state.profile, recordedSessions, currentDate, browserClient, yogaDays]);

  const recordMissedDays = useCallback(async (missed: WorkoutSession[]): Promise<boolean> => {
    const current = stateRef.current;
    let saved = missed;
    if (current.mode === "supabase" && browserClient) {
      try {
        const ids = await Promise.all(missed.map((session) => saveCloudMissedDay(browserClient, session)));
        // A null id means a workout was logged for that day elsewhere; keep the local copy out of the way.
        saved = missed.flatMap((session, index) => ids[index] ? [{ ...session, id: ids[index] as string }] : []);
      } catch (error) {
        // If the database function is not deployed yet, keep the answer on this device so the client is never stuck.
        const code = (error as { code?: string })?.code;
        if (code !== "PGRST202" && code !== "42883") {
          setSaveError(error instanceof Error ? error.message : "RozFit could not save the reason. Try again when you’re back online.");
          return false;
        }
      }
    }
    const latest = stateRef.current;
    const dates = new Set(saved.map((session) => session.date));
    updateState({ ...latest, sessions: [...latest.sessions.filter((session) => !dates.has(session.date)), ...saved].sort((a, b) => a.date.localeCompare(b.date)) });
    return true;
  }, [browserClient, updateState]);

  const value = useMemo<FitTrackContextValue>(() => ({
    state, getState, updateState, ready, isDemo: state.mode === "demo", accountLoading, authChecked, browserClient, currentDate,
    trainerRuleSettings, planningProfile, care, setCare, recordedSessions, notice, setNotice, saveError, savingSession,
    retryPendingSessions, upsertSession, recordMissedDays, updateProfile, completeOnboarding, stageOnboarding, signOut, deleteAccount, refreshTrainerClients, weightUnit, setWeightUnit, theme, setTheme, figure, figureChoice, setFigure, celebrating, setCelebrating, levelChange, dismissLevelChange, yogaDays, yogaLog, recordYoga,
  }), [yogaDays, yogaLog, recordYoga, levelChange, dismissLevelChange, celebrating, stageOnboarding, recordMissedDays, state, getState, updateState, ready, accountLoading, authChecked, browserClient, currentDate, trainerRuleSettings, planningProfile, care, setCare,
    recordedSessions, notice, saveError, savingSession, retryPendingSessions, upsertSession, updateProfile, completeOnboarding, signOut, deleteAccount, refreshTrainerClients, weightUnit, setWeightUnit, theme, setTheme, figure, figureChoice, setFigure]);

  return <FitTrackContext.Provider value={value}>{children}</FitTrackContext.Provider>;
}
