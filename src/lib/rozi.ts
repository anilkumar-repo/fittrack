import { calculateAchievements, type AchievementId } from "./achievements.ts";
import { weekdayOf } from "./dates.ts";
import { buildStreakTimeline, type StreakRepair } from "./streak.ts";
import { calculatePersonalRecords } from "./progress.ts";
import type { Profile, WorkoutSession } from "./types";

/** Every picture of Rozi, the RozFit mascot. Each is a file in public/rozi. */
export const ROZI_MOODS = [
  "base", "morning", "afternoon", "evening", "night", "cheer", "streak-risk", "grumpy", "comeback", "milestone",
  "trophy", "personal-record", "rest", "care", "workout", "energy-1", "energy-2", "energy-3", "energy-4", "energy-5",
  "hello", "signin", "full-body", "upper-body", "lower-body", "stretch", "water", "mobility",
  // 2026-11-17 time-of-day, chat and recovery moments (IMAGE_PROMPTS Part F/G)
  "rest-morning", "rest-afternoon", "rest-evening", "train-morning", "train-afternoon", "train-evening", "done-day", "done-night",
  "chat-hello", "chat-thinking", "chat-idea", "recovery-roller", "recovery-ice", "report-card",
] as const;
export type RoziMood = (typeof ROZI_MOODS)[number];

/** Redrawn with the final Rozi look (2026-12-25). A new folder, because phones keep the old files for 30 days or more. */
const FINAL_LOOK = new Set<string>(["train-morning", "train-afternoon", "train-evening", "rest-morning", "rest-afternoon", "rest-evening", "done-day", "done-night", "personal-record", "trophy"]);

export function roziPicture(mood: string): string {
  return `/rozi/${FINAL_LOOK.has(mood) ? "v2/" : ""}${mood}.webp`;
}

export interface Streak {
  /** Planned training days completed in a row, up to today. Rest days never break it. */
  current: number;
  best: number;
  /** True once at least one workout has been completed. */
  started: boolean;
  /** A planned training day before today was missed and nothing has been completed since. */
  broken: boolean;
  /** Days since the last completed workout, or null if there has never been one. */
  daysSinceLastWorkout: number | null;
  todayPlanned: boolean;
  todayDone: boolean;
  /** Today's workout is the first one after a missed day. */
  comebackToday: boolean;
  /** Repairs left for this streak (see streak.ts). */
  repairsLeft: number;
  /** Set while a broken streak can still be won back by a workout. */
  repair: StreakRepair | null;
  /** Today's workout repaired the streak. */
  repairedToday: boolean;
}

const LONG_BREAK_DAYS = 14;


/**
 * The streak follows the streak calendar (see streak.ts): workouts build it, rest days never break it,
 * a missed day can be repaired by a workout within 7 days (5 repairs per streak), and missing for illness,
 * soreness or travel only pauses it.
 */
export function calculateStreak(profile: Pick<Profile, "trainingDays" | "trainingStartDate" | "pastTrainingDays">, sessions: WorkoutSession[], today: string, yogaDays: string[] = []): Streak {
  const timeline = buildStreakTimeline(profile, sessions, today, yogaDays);
  const done = Object.entries(timeline.days).filter(([, status]) => status === "done").map(([date]) => date).sort();
  const todayDone = timeline.days[today] === "done";
  const lastDone = done.at(-1) ?? null;
  const daysSinceLastWorkout = lastDone === null ? null : Math.round((Date.parse(`${today}T12:00:00Z`) - Date.parse(`${lastDone}T12:00:00Z`)) / 86_400_000);
  const todayPlanned = today >= profile.trainingStartDate && profile.trainingDays.includes(weekdayOf(today));
  // A comeback: today's workout repaired a broken streak, or started a new one after earlier workouts.
  const comebackToday = todayDone && (timeline.repairedOn.includes(today) || (timeline.current === 1 && done.length > 1));
  return {
    current: timeline.current, best: timeline.best, started: done.length > 0, broken: timeline.broken,
    daysSinceLastWorkout, todayPlanned, todayDone, comebackToday,
    repairsLeft: timeline.repairsLeft, repair: timeline.repair, repairedToday: timeline.repairedOn.includes(today),
  };
}

export interface WorkoutWins {
  newRecord: boolean;
  /** A big achievement (10 or 25 workouts, 4 weeks in a row) was earned with this workout. */
  bigMilestone: boolean;
  milestone: boolean;
  earned: AchievementId[];
}

const BIG_MILESTONES = new Set<AchievementId>(["ten-workouts", "twenty-five-workouts", "four-weeks"]);

/** What a workout saved on `date` achieved: new load records and newly earned badges. */
export function winsForWorkout(sessions: WorkoutSession[], date: string, sessionsPerWeek: number): WorkoutWins {
  const without = sessions.filter((session) => session.date !== date);
  const before = calculatePersonalRecords(without);
  const after = calculatePersonalRecords(sessions);
  const newRecord = after.some((record) => record.date === date && before.some((old) => old.exerciseId === record.exerciseId && record.loadKg > old.loadKg));
  const earnedBefore = new Set(calculateAchievements(without, sessionsPerWeek, before.length).filter((item) => item.earned).map((item) => item.id));
  const earned = calculateAchievements(sessions, sessionsPerWeek, after.length).filter((item) => item.earned && !earnedBefore.has(item.id)).map((item) => item.id);
  return { newRecord, bigMilestone: earned.some((id) => BIG_MILESTONES.has(id)), milestone: earned.length > 0, earned };
}

export interface RoziMoment {
  mood: RoziMood;
  title: string;
  message: string;
}

interface MomentInput {
  streak: Streak;
  todaySession?: WorkoutSession;
  hour: number;
  name: string;
  wins?: WorkoutWins;
  /** Why the person started (from Get started); quoted after a long break. */
  why?: string;
  /** The streak is already on screen next to the message (Home's card): don't repeat it once today is done. */
  streakShown?: boolean;
}

function timeOfDay(hour: number): "morning" | "afternoon" | "evening" | "night" {
  return hour < 12 ? "morning" : hour < 17 ? "afternoon" : hour < 21 ? "evening" : "night";
}

/** Which Rozi to show on Home, and what Rozi says. Kind words always; grumpy only for a missed day. */
export function roziMoment({ streak, todaySession, hour, name, wins, why, streakShown }: MomentInput): RoziMoment {
  const reason = why?.trim() ? ` Remember why you started: “${why.trim()}”.` : "";
  const run = streak.current;
  const inARow = `${run} ${run === 1 ? "session" : "sessions"} in a row`;
  if (todaySession?.status === "completed") {
    if (wins?.newRecord) return { mood: "personal-record", title: "New personal record!", message: `You lifted more than ever before.${streakShown ? "" : ` ${inARow}.`}` };
    if (wins?.bigMilestone) return { mood: "trophy", title: "Big milestone!", message: "You earned a new achievement. Look how far you’ve come." };
    if (wins?.milestone) return { mood: "milestone", title: "Achievement unlocked!", message: "A new badge is waiting on your Progress page." };
    if (streak.repairedToday) return { mood: "cheer", title: "Streak repaired!", message: `Your streak is back: ${inARow}. ${streak.repairsLeft} ${streak.repairsLeft === 1 ? "repair" : "repairs"} left.` };
    if (streak.comebackToday) return { mood: "comeback", title: "Welcome back!", message: "You came back, and that’s what counts. New streak started." };
    if (timeOfDay(hour) === "night") return { mood: "done-night", title: "Workout done. Sleep well!", message: run > 1 && !streakShown ? `${inARow}. Recovery happens tonight.` : "Great job today. Recovery happens tonight." };
    return { mood: "done-day", title: "Workout done!", message: run > 1 && !streakShown ? `That’s ${inARow}. Keep it going!` : "Great job showing up today." };
  }
  if (todaySession?.status === "in_progress") return { mood: "workout", title: "You’ve got this", message: "Workout in progress. Take your time between sets." };
  if (todaySession?.checkIn?.pain || todaySession?.plan.sessionType === "recovery") {
    return { mood: "care", title: "Take it gently today", message: "Recovery counts too. Stop anything that hurts." };
  }
  if (streak.broken) {
    if ((streak.daysSinceLastWorkout ?? 0) >= LONG_BREAK_DAYS) return { mood: "comeback", title: `I missed you, ${name}!`, message: `No pressure. Your next session is a gentle restart.${reason}` };
    if ((streak.daysSinceLastWorkout ?? 0) >= 5 && !streak.repair) return { mood: "comeback", title: `Ready for a comeback, ${name}?`, message: `It’s been ${streak.daysSinceLastWorkout} days. Even 10 minutes today restarts your streak.${reason}` };
    if (streak.repair) {
      const by = new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${streak.repair.deadline}T12:00:00Z`));
      return { mood: "grumpy", title: "Hmph. We missed one.", message: `Do a workout by ${by} to win back your ${streak.repair.lostStreak}-workout streak.` };
    }
    return { mood: "grumpy", title: "Hmph. We missed one.", message: "It happens. Your next workout starts a fresh streak, and I’ll be here." };
  }
  // Only a real streak can be "at risk". With nothing to lose yet (day 1), Rozi is simply ready to train: never worried.
  if (streak.todayPlanned && !streak.todayDone && hour >= 17 && run > 0) {
    return { mood: "streak-risk", title: "Still time today!", message: `Keep your ${inARow} going. Even a short session counts.` };
  }
  const period = timeOfDay(hour);
  if (!streak.todayPlanned) {
    // Rest days follow the clock too: a morning stretch, an afternoon water reminder, an evening on the sofa, then sleep.
    const safe = run > 0 ? ` Your streak is safe: ${inARow}.` : "";
    if (period === "night") return { mood: "night", title: `Good night, ${name}`, message: "Rest day done. Sleep well." };
    if (period === "morning") return { mood: "rest-morning", title: `Good morning, ${name}`, message: `Rest day. A slow start and a few minutes of stretching keep you loose.${safe}` };
    if (period === "afternoon") return { mood: "rest-afternoon", title: "Rest day", message: `Recharge and keep sipping water.${safe}` };
    return { mood: "rest-evening", title: "Rest day", message: `Feet up — your muscles grow while you rest.${safe}` };
  }
  const greeting = { morning: "Good morning", afternoon: "Good afternoon", evening: "Good evening", night: "Good evening" }[period];
  const mood: RoziMood = period === "morning" ? "train-morning" : period === "afternoon" ? "train-afternoon" : "train-evening";
  return { mood, title: `${greeting}, ${name}`, message: run > 0 ? `${inARow}. Today’s workout is ready when you are.` : "Today’s workout is ready when you are." };
}

export const ENERGY_LABELS = ["Drained", "Low", "Okay", "Good", "Great"] as const;

export function energyMood(level: number): RoziMood {
  const clamped = Math.min(5, Math.max(1, Math.round(level)));
  return `energy-${clamped}` as RoziMood;
}

export const EFFORT_LABELS = ["Very easy", "Easy", "Light", "Light", "Moderate", "Moderate", "Hard", "Hard", "Very hard", "Maximal"] as const;

/** The harder it was (1 to 10), the more tired Rozi looks. */
export function effortMood(effort: number): RoziMood {
  return energyMood(6 - Math.ceil(effort / 2));
}

// ---------- Motion (Phase 5) ----------

/**
 * How Rozi moves in each picture: a small loop that matches the moment, never a distraction.
 * wave = hello / morning, yawn = waking up, sleep = slow breathing at night, cheer = a happy hop,
 * think = a slow head tilt, pop = a quick "aha" bounce, float = a gentle bob (everything else).
 */
export type RoziMotion = "wave" | "yawn" | "sleep" | "cheer" | "think" | "pop" | "float";

const MOTIONS: Partial<Record<RoziMood, RoziMotion>> = {
  hello: "wave", signin: "wave", "chat-hello": "wave", morning: "wave", "train-morning": "wave", "train-evening": "wave",
  "rest-morning": "yawn", stretch: "yawn", mobility: "yawn",
  night: "sleep", "done-night": "sleep", rest: "sleep", "rest-evening": "sleep", "recovery-roller": "sleep", evening: "sleep",
  cheer: "cheer", trophy: "cheer", "done-day": "cheer", milestone: "cheer", "personal-record": "cheer", comeback: "cheer", "energy-5": "cheer",
  "chat-thinking": "think", grumpy: "think", "streak-risk": "think", "energy-1": "think",
  "chat-idea": "pop", "report-card": "pop", "recovery-ice": "pop",
};

export function roziMotion(mood: RoziMood): RoziMotion {
  return MOTIONS[mood] ?? "float";
}
