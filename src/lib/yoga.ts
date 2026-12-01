// ---------- Yoga (Phase 1, 2026-11-26; docs/YOGA_PLAN.md) ----------
// Its own tab, poses and flows, separate from Stretch & mobility. Pose and flow content lives in yoga-data.ts.

import { YOGA_FLOWS, YOGA_POSES } from "./yoga-data.ts";
import { shiftDate, weekDates } from "./dates.ts";
import { FLEX_KEY } from "./flexibility.ts";
import { VOICE_KEY } from "./voice.ts";
import { YOGA_FRAMES } from "./yoga-frames.ts";
import { youTubeId, type MoveVideo } from "./mobility.ts";

export type YogaGroup = "standing" | "kneeling" | "front" | "seated" | "back";
export type YogaLevel = "beginner" | "intermediate";
/** Reasons to skip or change a pose. "pregnancy" poses are hidden when the pregnancy setting is on. */
export type YogaCaution = "knees" | "lower-back" | "wrists" | "neck" | "shoulders" | "hips" | "balance" | "blood-pressure" | "pregnancy";
export type YogaGoal = "wake" | "desk" | "hips" | "full" | "bed";

export interface YogaPose {
  /** Stable id; also the picture name (public/yoga/v1/{id}-{f|m}.webp). Never rename. */
  id: string;
  name: string;
  sanskrit?: string;
  group: YogaGroup;
  level: YogaLevel;
  /** Plain words, e.g. ["Hamstrings", "Calves"]. */
  targets: string[];
  /** 2–4 short steps to get into the pose. */
  how: string[];
  /** What you should feel. */
  feel: string;
  /** Breath cue while holding. */
  breath: string;
  /** An easier version anyone can do. */
  easier: string;
  avoid: YogaCaution[];
  /** One sentence on what to do instead, when there are cautions. */
  avoidNote?: string;
  /** Done on each side (left, then right). */
  sides: boolean;
  /** A comfortable beginner hold, in seconds (per side). */
  holdSeconds: number;
}

export interface YogaFlowStep { pose: string; seconds: number; side?: "left" | "right"; cue?: string }

export interface YogaFlow {
  id: string;
  title: string;
  goal: YogaGoal;
  level: YogaLevel;
  /** One sentence shown on the card. */
  blurb: string;
  steps: YogaFlowStep[];
}

export { YOGA_FLOWS, YOGA_POSES };

export const GROUP_LABELS: Record<YogaGroup, string> = {
  standing: "Standing", kneeling: "Kneeling and on hands", front: "Lying on your front", seated: "Seated", back: "Lying on your back",
};
export const GOAL_LABELS: Record<YogaGoal, string> = {
  wake: "Wake up", desk: "Desk reset", hips: "Hips and back", full: "Full body", bed: "Before bed",
};
export const CAUTION_LABELS: Record<YogaCaution, string> = {
  knees: "Sore or injured knees", "lower-back": "Lower back pain", wrists: "Sore wrists", neck: "Neck problems", shoulders: "Shoulder injury",
  hips: "Hip injury", balance: "Poor balance or dizziness", "blood-pressure": "High blood pressure", pregnancy: "Pregnancy",
};

const BY_ID = new Map(YOGA_POSES.map((pose) => [pose.id, pose]));

export function yogaPose(id: string): YogaPose | undefined {
  return BY_ID.get(id);
}

export function yogaFlow(id: string): YogaFlow | undefined {
  return YOGA_FLOWS.find((flow) => flow.id === id) ?? (id.startsWith("challenge-") ? challengeFlow(Number(id.slice(10))) : undefined);
}

/** Which body the pictures show: the person's figure setting; "neutral" uses the female set. */
export type YogaBody = "f" | "m";
export function yogaBody(figure: string | undefined): YogaBody {
  return figure === "male" ? "m" : "f";
}

/** The moving loop's frames for a pose (Phase 4), or [] when the pose only has a still picture. */
export function yogaFrames(id: string, body: YogaBody): string[] {
  const count = YOGA_FRAMES[id] ?? 0;
  return Array.from({ length: count }, (_, index) => `/yoga/frames/v1/${id}-${body}-${index + 1}.webp`);
}

export function posePicture(id: string, body: YogaBody): string {
  return `/yoga/v1/${id}-${body}.webp`;
}

/** Whole minutes for a flow (rounded up, at least 1), counting a few seconds to move between poses. */
export function flowMinutes(flow: YogaFlow): number {
  const seconds = flow.steps.reduce((total, step) => total + step.seconds + 4, 0);
  return Math.max(1, Math.round(seconds / 60));
}

/** A flow with the poses that aren't safe in pregnancy left out (the pregnancy setting). */
export function safeFlow(flow: YogaFlow, pregnant: boolean): YogaFlow {
  if (!pregnant) return flow;
  return { ...flow, steps: flow.steps.filter((step) => !yogaPose(step.pose)?.avoid.includes("pregnancy")) };
}

// ---------- Rozi suggests a flow (Phase 2, 2026-11-26) ----------

export interface YogaSuggestionInput {
  hour: number;
  restDay: boolean;
  /** Pain ticked in the latest check-in or review (last 3 days). */
  pain?: boolean;
  /** Latest check-in, 1–5 (last 2 days). */
  soreness?: number;
  energy?: number;
  /** Yesterday's workout worked the legs (Legs, Lower, Foundation days). */
  legDayYesterday?: boolean;
  /** "Manage stress" is one of their reasons for starting. */
  stressed?: boolean;
  /** "Mostly seated" typical day. */
  seatedDay?: boolean;
  /** Already did a flow today: no nudge. */
  doneToday?: boolean;
}

export type YogaSuggestion = { kind: "flow"; flowId: string; reason: string } | { kind: "breath"; patternId: BreathPattern["id"]; reason: string };

/**
 * What Rozi suggests on Home and the Yoga tab. Safety first: with pain, only breathing (never stretching through pain).
 * Then soreness and leg days, low energy, evening wind-down, stress, sitting, mornings and rest days.
 */
export function yogaSuggestion(input: YogaSuggestionInput): YogaSuggestion | null {
  const flow = (flowId: string, reason: string): YogaSuggestion => ({ kind: "flow", flowId, reason });
  const breath = (patternId: BreathPattern["id"], reason: string): YogaSuggestion => ({ kind: "breath", patternId, reason });
  if (input.pain) return breath("box", "Something hurts, so no stretching today. Slow breathing helps your body settle.");
  if (input.doneToday) return null;
  if (input.hour >= 20) return input.stressed || (input.energy ?? 5) <= 2
    ? breath("478", "Wind down for sleep with 4-7-8 breathing.")
    : flow("calm-before-bed", "Ten slow minutes to help you sleep well.");
  if ((input.soreness ?? 0) >= 4 || input.legDayYesterday) return flow("legs-hips-recovery", input.legDayYesterday ? "Yesterday was leg day. This eases tight hips and hamstrings." : "Feeling sore? Gentle stretches help you recover.");
  if ((input.energy ?? 5) <= 2) return input.hour < 12 ? flow("morning-wake-up", "Low on energy? Ease into the day gently.") : breath("box", "Low on energy? Two minutes of calm breathing helps.");
  if (input.stressed && input.hour >= 12) return breath("box", "You said stress is one of your reasons. Two minutes of box breathing helps.");
  if (input.seatedDay && input.hour >= 11 && input.hour < 18) return flow("desk-reset", "You sit most of the day. Five minutes undoes the stiffness.");
  if (input.hour < 10) return flow("morning-wake-up", "Start the day loose and awake.");
  if (input.restDay) return flow("beginner-full-body", "Rest day from weights: a gentle flow keeps you moving.");
  return null;
}

/** Workouts that work the legs hard enough to want a hips-and-legs flow the next day. */
export function isLegDay(focus: string | undefined): boolean {
  return Boolean(focus && /^(Legs|Lower|Foundation)/.test(focus));
}

// ---------- Custom flows Rozi builds on request (Phase 2) ----------

export const FLOW_FOCUSES = ["hips", "back", "hamstrings", "shoulders", "core", "balance", "calm", "morning", "full"] as const;
export type FlowFocus = (typeof FLOW_FOCUSES)[number];
export const FOCUS_LABELS: Record<FlowFocus, string> = {
  hips: "Hips", back: "Back", hamstrings: "Hamstrings", shoulders: "Shoulders", core: "Core", balance: "Balance", calm: "Calm and sleep", morning: "Morning", full: "Full body",
};
/** Hand-picked poses for each focus (a fixed list, so a flow is always sensible and safe to combine). */
const FOCUS_POOLS: Record<FlowFocus, string[]> = {
  hips: ["low-lunge", "goddess-pose", "half-splits", "childs-pose", "butterfly-pose", "happy-baby", "reclined-butterfly", "supine-twist"],
  back: ["cat-pose", "cow-pose", "thread-the-needle", "puppy-pose", "childs-pose", "sphinx-pose", "cobra-pose", "bridge-pose", "supine-twist"],
  hamstrings: ["standing-forward-fold", "half-lift", "downward-dog", "half-splits", "head-to-knee", "seated-forward-fold", "legs-up-the-wall"],
  shoulders: ["reverse-warrior", "extended-side-angle", "cat-pose", "cow-pose", "thread-the-needle", "puppy-pose", "downward-dog"],
  core: ["chair-pose", "tabletop", "plank-pose", "locust-pose", "boat-pose", "bridge-pose"],
  balance: ["mountain-pose", "tree-pose", "chair-pose", "high-lunge", "warrior-1", "warrior-2"],
  calm: ["easy-seat", "cat-pose", "cow-pose", "childs-pose", "reclined-butterfly", "supine-twist", "legs-up-the-wall"],
  morning: ["mountain-pose", "standing-forward-fold", "half-lift", "low-lunge", "warrior-2", "downward-dog", "cobra-pose", "childs-pose"],
  full: ["mountain-pose", "standing-forward-fold", "half-lift", "warrior-1", "warrior-2", "triangle-pose", "tree-pose", "downward-dog", "cobra-pose", "childs-pose", "bridge-pose", "supine-twist"],
};
const GROUP_ORDER: Record<YogaGroup, number> = { standing: 0, kneeling: 1, front: 2, seated: 3, back: 4 };
const MAX_CUSTOM_STEPS = 40;

/**
 * Builds a flow for a focus and length: the focus's poses (beginner ones only for beginners; none that are unsafe in
 * pregnancy when that's on), standing first and lying down last, each side in turn, ending in corpse pose. Holds
 * stretch (up to 90 s) to fill the minutes asked for.
 */
export function buildYogaFlow(input: { focus: FlowFocus; minutes: number; beginner?: boolean; pregnant?: boolean }): YogaFlow {
  const minutes = Math.max(5, Math.min(40, Math.round(input.minutes)));
  const target = minutes * 60;
  // Pool order is importance: the first poses are kept when a short flow has to drop some.
  let pool = FOCUS_POOLS[input.focus].map((id) => yogaPose(id)).filter((pose): pose is YogaPose => Boolean(pose))
    .filter((pose) => !(input.beginner && pose.level === "intermediate") && !(input.pregnant && pose.avoid.includes("pregnancy")));
  const end: YogaFlowStep = { pose: "corpse-pose", seconds: target >= 900 ? 120 : 60 };
  const stepsFor = (poses: YogaPose[], hold: (pose: YogaPose) => number): YogaFlowStep[] => [...poses]
    .sort((x, y) => GROUP_ORDER[x.group] - GROUP_ORDER[y.group])
    .flatMap((pose) => pose.sides
      ? [{ pose: pose.id, seconds: hold(pose), side: "left" as const }, { pose: pose.id, seconds: hold(pose), side: "right" as const }]
      : [{ pose: pose.id, seconds: hold(pose) }]);
  const length = (steps: YogaFlowStep[]) => steps.reduce((sum, step) => sum + step.seconds + 4, 0) + end.seconds + 4;
  const baseHold = (pose: YogaPose) => Math.min(60, pose.holdSeconds);
  // Too long: drop the least important poses (keep at least three).
  while (pool.length > 3 && length(stepsFor(pool, baseHold)) > target + 45) pool = pool.slice(0, -1);
  // Too short: more rounds of the same sequence, one pose at a time (never past the target), then longer holds (up to
  // 90 s) to fill what's left.
  const one = stepsFor(pool, baseHold);
  const queue = [one, one, one, one].flat();
  let steps: YogaFlowStep[] = [];
  for (let i = 0; i < queue.length;) {
    const size = queue[i].side === "left" ? 2 : 1; // left and right always go together
    const next = queue.slice(i, i + size);
    if (steps.length + size > MAX_CUSTOM_STEPS - 1 || length([...steps, ...next]) > target + 30) break;
    steps = [...steps, ...next];
    i += size;
  }
  const holds = steps.reduce((sum, step) => sum + step.seconds, 0);
  const factor = Math.max(1, Math.min(90 / 20, (holds + target - length(steps)) / Math.max(1, holds)));
  steps = steps.map((step) => ({ ...step, seconds: Math.min(90, Math.max(step.seconds, Math.floor((step.seconds * factor) / 5) * 5)) }));
  steps = [...steps.slice(0, MAX_CUSTOM_STEPS - 1), end];
  const flow: YogaFlow = { id: `custom-${input.focus}-${minutes}`, title: `${FOCUS_LABELS[input.focus]} flow`, goal: input.focus === "calm" ? "bed" : input.focus === "morning" ? "wake" : input.focus === "hips" || input.focus === "back" ? "hips" : "full", level: input.beginner ? "beginner" : "intermediate", blurb: "", steps };
  return { ...flow, blurb: `A ${flowMinutes(flow)}-minute ${FOCUS_LABELS[input.focus].toLowerCase()} flow Rozi made for you.` };
}

/** A flow in a link: "low-lunge.l.30,low-lunge.r.30,corpse-pose.90". */
export function encodeFlowSteps(steps: YogaFlowStep[]): string {
  return steps.map((step) => [step.pose, ...(step.side ? [step.side[0]] : []), step.seconds].join(".")).join(",");
}

/**
 * Reads a flow from a link. Links can be typed or edited by anyone, so only real poses, "l"/"r" sides, 10–180 s holds
 * and at most 40 steps get through; anything else makes it null (nothing is shown).
 */
export function decodeFlowSteps(text: string | null | undefined): YogaFlowStep[] | null {
  if (!text || text.length > 2000) return null;
  const steps: YogaFlowStep[] = [];
  for (const part of text.split(",")) {
    const bits = part.split(".");
    const pose = yogaPose(bits[0] ?? "");
    const side = bits.length === 3 ? (bits[1] === "l" ? "left" : bits[1] === "r" ? "right" : null) : undefined;
    const seconds = Number(bits.at(-1));
    if (!pose || side === null || bits.length < 2 || bits.length > 3 || !Number.isInteger(seconds) || seconds < 10 || seconds > 180) return null;
    if (Boolean(side) !== pose.sides) return null;
    steps.push({ pose: pose.id, seconds, ...(side ? { side } : {}) });
  }
  return steps.length && steps.length <= MAX_CUSTOM_STEPS ? steps : null;
}

/** Plain title for a custom flow: letters, numbers, spaces and simple punctuation, at most 40 characters. */
export function cleanFlowTitle(title: string | null | undefined): string {
  const clean = (title ?? "").replace(/[^\p{L}\p{N} '&,.-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 40);
  return clean || "My flow";
}

// ---------- My flows (saved on this device) ----------

const MY_FLOWS_KEY = "rozfit-my-flows";
export interface SavedFlow { id: string; title: string; steps: string; savedAt: string }

export function readMyFlows(): SavedFlow[] {
  try {
    const raw = window.localStorage.getItem(MY_FLOWS_KEY);
    const list = raw ? JSON.parse(raw) as SavedFlow[] : [];
    return Array.isArray(list) ? list.filter((item) => decodeFlowSteps(item.steps)).slice(0, 30) : [];
  } catch { return []; }
}

export function saveMyFlow(title: string, steps: YogaFlowStep[]): SavedFlow[] {
  const item: SavedFlow = { id: `mine-${Date.now().toString(36)}`, title: cleanFlowTitle(title), steps: encodeFlowSteps(steps), savedAt: new Date().toISOString() };
  const next = [item, ...readMyFlows()].slice(0, 30);
  try { window.localStorage.setItem(MY_FLOWS_KEY, JSON.stringify(next)); } catch { /* not saved on this device */ }
  return next;
}

export function deleteMyFlow(id: string): SavedFlow[] {
  const next = readMyFlows().filter((item) => item.id !== id);
  try { window.localStorage.setItem(MY_FLOWS_KEY, JSON.stringify(next)); } catch { /* unchanged */ }
  return next;
}

// ---------- Breathing ----------

export interface BreathPattern { id: "box" | "478"; title: string; blurb: string; phases: Array<{ label: "Breathe in" | "Hold" | "Breathe out"; seconds: number }>; rounds: number }

export const BREATH_PATTERNS: BreathPattern[] = [
  { id: "box", title: "Box breathing", blurb: "Four counts in, hold, out, hold. Steadies you in about 2 minutes.", rounds: 8,
    phases: [{ label: "Breathe in", seconds: 4 }, { label: "Hold", seconds: 4 }, { label: "Breathe out", seconds: 4 }, { label: "Hold", seconds: 4 }] },
  { id: "478", title: "4-7-8 for sleep", blurb: "In for 4, hold for 7, out slowly for 8. Helps you wind down for bed.", rounds: 4,
    phases: [{ label: "Breathe in", seconds: 4 }, { label: "Hold", seconds: 7 }, { label: "Breathe out", seconds: 8 }] },
];

// ---------- Done today (kept on this device until yoga sessions sync to the account) ----------

const DONE_KEY = "rozfit-yoga-done";

/** `synced`: the account confirmed this flow, so it is never uploaded again (even if later deleted there). */
export interface YogaDone { flowId: string; minutes: number; synced?: boolean }

function editDone(change: (map: Record<string, YogaDone[]>) => void): void {
  try {
    const raw = window.localStorage.getItem(DONE_KEY);
    if (!raw) return;
    const map = JSON.parse(raw) as Record<string, YogaDone[]>;
    change(map);
    window.localStorage.setItem(DONE_KEY, JSON.stringify(map));
  } catch { /* best effort */ }
}

/** The account saved this flow (recordYoga): mark one matching phone copy as confirmed. */
export function markFlowSynced(flowId: string, minutes: number, date: string): void {
  editDone((map) => { const item = (map[date] ?? []).find((done) => !done.synced && done.flowId === flowId && done.minutes === minutes); if (item) item.synced = true; });
}

/** After a sync that put everything in the account: every phone copy is confirmed. */
export function markAllYogaSynced(): void {
  editDone((map) => { for (const list of Object.values(map)) for (const item of Array.isArray(list) ? list : []) item.synced = true; });
}

/**
 * Forgets this phone's yoga (finished flows and "touch your toes?" answers; with `everything`, also My flows, the
 * pregnancy setting and the owner note). Used by "Delete my workout data" and, with everything, by deleting the
 * account. Sign-out clears only what reached the account (see yoga-sync.ts).
 */
export function clearYogaDevice(everything = false): void {
  const keys = [DONE_KEY, FLEX_KEY, ...(everything ? [MY_FLOWS_KEY, PREGNANT_KEY, YOGA_OWNER_KEY, VOICE_KEY] : [])];
  try { for (const key of keys) window.localStorage.removeItem(key); } catch { /* storage blocked: nothing saved to clear */ }
}

// Whose account this phone's yoga was last moved into. Yoga done while signed out after a sign-out that couldn't
// upload still counts as that person's, so it is never shown in or uploaded to someone else's account.
const YOGA_OWNER_KEY = "rozfit-yoga-owner";
export function readYogaOwner(): string | null { try { return window.localStorage.getItem(YOGA_OWNER_KEY); } catch { return null; } }
export function setYogaOwner(userId: string): void { try { window.localStorage.setItem(YOGA_OWNER_KEY, userId); } catch { /* best effort */ } }
/** May this phone's yoga be shown in / moved into this account? (Yes when it has no owner yet, or it's theirs.) */
export function deviceYogaFor(userId: string, owner: string | null = readYogaOwner()): boolean { return !owner || owner === userId; }

/** After a sign-out whose upload fully succeeded: the account has everything, so this phone forgets it. */
export function clearSyncedYoga(): void {
  try { for (const key of [DONE_KEY, FLEX_KEY, YOGA_OWNER_KEY]) window.localStorage.removeItem(key); } catch { /* best effort */ }
}

export function markFlowDone(flowId: string, minutes: number, date: string): void {
  try {
    const raw = window.localStorage.getItem(DONE_KEY);
    const map = raw ? JSON.parse(raw) as Record<string, YogaDone[]> : {};
    map[date] = [...(map[date] ?? []), { flowId, minutes }];
    const keep = Object.keys(map).sort().slice(-120);
    window.localStorage.setItem(DONE_KEY, JSON.stringify(Object.fromEntries(keep.map((key) => [key, map[key]]))));
  } catch { /* not remembered on this device */ }
}

export function flowsDoneOn(date: string): YogaDone[] {
  try { const raw = window.localStorage.getItem(DONE_KEY); return raw ? (JSON.parse(raw) as Record<string, YogaDone[]>)[date] ?? [] : []; } catch { return []; }
}

// ---------- Settings kept on this device ----------

const PREGNANT_KEY = "rozfit-yoga-pregnant";
export function readPregnant(): boolean { try { return window.localStorage.getItem(PREGNANT_KEY) === "1"; } catch { return false; } }
export function savePregnant(on: boolean): void { try { if (on) window.localStorage.setItem(PREGNANT_KEY, "1"); else window.localStorage.removeItem(PREGNANT_KEY); } catch { /* applies until reload */ } }

// ---------- Phase 3: the log, the 30-day challenge and progress (2026-11-30) ----------

const FLOW_ID = /^[a-z0-9-]{1,64}$/;
/** A real calendar day (so "2026-02-30" is refused here, not by the database for a whole batch). */
export function isRealDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}
/** Only entries the database would accept (this phone's copy isn't trusted). */
export function cleanYogaEntries(list: YogaEntry[]): YogaEntry[] {
  return list.filter((item) => isRealDate(item.date) && FLOW_ID.test(item.flowId) && Number.isInteger(item.minutes) && item.minutes >= 1 && item.minutes <= 180);
}

/**
 * The phone's flows the account doesn't have yet. Only copies never confirmed by the account are candidates; per
 * date + flow + minutes, the account's rows count first against the confirmed copies, then against the rest. So a
 * flow deleted from the account on another phone never comes back from this one.
 */
export function missingFromAccount(local: YogaEntry[], account: YogaEntry[]): YogaEntry[] {
  const key = (item: YogaEntry) => `${item.date}|${item.flowId}|${item.minutes}`;
  const have = new Map<string, number>();
  for (const item of account) have.set(key(item), (have.get(key(item)) ?? 0) + 1);
  for (const item of local) if (item.synced) have.set(key(item), (have.get(key(item)) ?? 0) - 1);
  return local.filter((item) => {
    if (item.synced) return false;
    const left = have.get(key(item)) ?? 0;
    if (left > 0) { have.set(key(item), left - 1); return false; }
    return true;
  });
}

/** One finished flow. The log merges this device's flows and the account's (yoga_sessions). */
export interface YogaEntry { date: string; flowId: string; minutes: number; synced?: boolean }

export function localYogaLog(): YogaEntry[] {
  try {
    const raw = window.localStorage.getItem(DONE_KEY);
    const map = raw ? JSON.parse(raw) as Record<string, YogaDone[]> : {};
    return Object.entries(map).flatMap(([date, list]) => (Array.isArray(list) ? list : []).map((item) => ({ date, flowId: String(item.flowId), minutes: Number(item.minutes) || 0, ...(item.synced ? { synced: true } : {}) })));
  } catch { return []; }
}

/** The same flow saved on this phone and in the account counts once: per date + flow + minutes, the larger count wins. */
export function mergeYogaLogs(a: YogaEntry[], b: YogaEntry[]): YogaEntry[] {
  const count = (list: YogaEntry[]) => list.reduce((map, item) => map.set(`${item.date}|${item.flowId}|${item.minutes}`, (map.get(`${item.date}|${item.flowId}|${item.minutes}`) ?? 0) + 1), new Map<string, number>());
  const left = count(a);
  const right = count(b);
  const keys = [...new Set([...left.keys(), ...right.keys()])].sort();
  return keys.flatMap((key) => {
    const [date, flowId, minutes] = key.split("|");
    return Array.from({ length: Math.max(left.get(key) ?? 0, right.get(key) ?? 0) }, () => ({ date, flowId, minutes: Number(minutes) }));
  });
}

export const CHALLENGE_DAYS = 30;
// A gentle week that repeats: wake up, hips, back, legs, shoulders, balance, then a calm full-body day.
const CHALLENGE_WEEK: FlowFocus[] = ["morning", "hips", "back", "hamstrings", "shoulders", "balance", "calm"];

/** Day 1–30 of the beginner challenge: beginner poses only, growing from 5 to 15 minutes. */
export function challengeFlow(day: number): YogaFlow | undefined {
  if (!Number.isInteger(day) || day < 1 || day > CHALLENGE_DAYS) return undefined;
  const focus = day === CHALLENGE_DAYS ? "full" : CHALLENGE_WEEK[(day - 1) % CHALLENGE_WEEK.length];
  const built = buildYogaFlow({ focus, minutes: 5 + Math.round((10 * (day - 1)) / (CHALLENGE_DAYS - 1)), beginner: true });
  return { ...built, id: `challenge-${day}`, title: `Day ${day} · ${FOCUS_LABELS[focus]}`, blurb: `Day ${day} of the 30-day beginner challenge.` };
}

export interface ChallengeProgress {
  /** Days finished in order (day 1, 2, 3 … with no gaps). */
  done: number;
  /** The next day to do, or null when all 30 are done. */
  next: number | null;
  /** One day at a time: the next day opens the day after the last one was finished. */
  unlocked: boolean;
  finished: boolean;
}

export function challengeProgress(log: YogaEntry[], today: string): ChallengeProgress {
  const finishedOn = new Map<number, string>();
  for (const item of log) {
    const match = /^challenge-(\d{1,2})$/.exec(item.flowId);
    const day = match ? Number(match[1]) : 0;
    if (day >= 1 && day <= CHALLENGE_DAYS && (!finishedOn.has(day) || item.date < (finishedOn.get(day) as string))) finishedOn.set(day, item.date);
  }
  let done = 0;
  while (done < CHALLENGE_DAYS && finishedOn.has(done + 1)) done += 1;
  const last = done ? finishedOn.get(done) as string : null;
  return { done, next: done < CHALLENGE_DAYS ? done + 1 : null, unlocked: !last || last < today, finished: done >= CHALLENGE_DAYS };
}

export interface YogaStats {
  weekMinutes: number;
  flows: number;
  totalMinutes: number;
  favourite: { title: string; count: number } | null;
  /** Minutes per week, oldest first, ending with this week. */
  weeks: Array<{ start: string; minutes: number }>;
}

/** Progress numbers from finished flows only. Weeks start on Monday, like the rest of the app. */
export function yogaStats(log: YogaEntry[], today: string, weekCount = 8): YogaStats {
  const weekStarts = (date: string) => weekDates(date)[0];
  const thisWeek = weekStarts(today);
  const weeks = Array.from({ length: weekCount }, (_, index) => ({ start: shiftDate(thisWeek, -7 * (weekCount - 1 - index)), minutes: 0 }));
  const byWeek = new Map(weeks.map((week) => [week.start, week]));
  const names = new Map<string, number>();
  for (const item of log) {
    const week = byWeek.get(weekStarts(item.date));
    if (week) week.minutes += item.minutes;
    const title = item.flowId.startsWith("challenge-") ? "30-day challenge" : yogaFlow(item.flowId)?.title;
    if (title) names.set(title, (names.get(title) ?? 0) + 1);
  }
  const [favourite] = [...names.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]));
  return {
    weekMinutes: byWeek.get(thisWeek)?.minutes ?? 0,
    flows: log.length,
    totalMinutes: log.reduce((sum, item) => sum + item.minutes, 0),
    favourite: favourite ? { title: favourite[0], count: favourite[1] } : null,
    weeks,
  };
}

/**
 * Train together (Phase 3): the flow everyone in a buddy group gets on a date. Worked out from the group and the date
 * alone, so every buddy's phone picks the same one with nothing stored; it changes every day.
 */
export function buddyFlow(groupId: string, date: string): YogaFlow {
  let hash = 0;
  for (const char of `${groupId}|${date}`) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return YOGA_FLOWS[hash % YOGA_FLOWS.length];
}

/**
 * Voice cue for a pose (Phase 4): the pose name and side, then one line on how to do it (the easier version when
 * chosen). "Switch sides" when the same pose goes on with the other side; "Last pose" before the final rest.
 */
export function cueText(input: { step: YogaFlowStep; previous?: YogaFlowStep; last: boolean; easier: boolean }): string {
  const pose = yogaPose(input.step.pose);
  if (!pose) return "";
  const switching = Boolean(input.previous && input.previous.pose === input.step.pose && input.previous.side && input.step.side && input.previous.side !== input.step.side);
  const name = `${pose.name}${input.step.side ? `, ${input.step.side} side` : ""}.`;
  const how = input.easier ? pose.easier : input.step.cue ?? pose.how[pose.how.length - 1];
  return [switching ? "Switch sides." : "", input.last ? "Last pose." : "", name, how].filter(Boolean).join(" ");
}

/**
 * Videos for yoga poses (2026-12-01), like MOBILITY_VIDEOS: paste a YouTube address here, keyed by pose id, only after
 * watching it and checking it matches the pose; it then plays inside RozFit. Every other pose opens a YouTube search
 * for the pose's English and Sanskrit name, so no link is ever invented.
 */
export const YOGA_VIDEOS: Record<string, string> = {};

export function poseVideo(pose: Pick<YogaPose, "id" | "name" | "sanskrit" | "level">): MoveVideo {
  const picked = YOGA_VIDEOS[pose.id];
  const id = picked ? youTubeId(picked) : null;
  if (picked && id) return { url: `https://www.youtube.com/watch?v=${id}`, embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1`, curated: true };
  const query = [pose.name, pose.sanskrit, "yoga pose tutorial", pose.level === "beginner" ? "for beginners" : ""].filter(Boolean).join(" ");
  return { url: `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, embedUrl: null, curated: false };
}
