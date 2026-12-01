import { shiftDate } from "./dates.ts";

/**
 * Monthly "touch your toes?" check-in (Yoga Phase 3, 2026-11-30). How far someone reaches in a gentle forward fold,
 * 1–5. Saved in the account (flexibility_checkins, owner-only) or, before signing in, on this phone.
 */
export const REACH_LEVELS = [
  { value: 1, label: "Knees" },
  { value: 2, label: "Mid-shin" },
  { value: 3, label: "Ankles" },
  { value: 4, label: "Toes" },
  { value: 5, label: "Palms flat" },
] as const;
export type Reach = (typeof REACH_LEVELS)[number]["value"];

export interface FlexEntry { date: string; reach: Reach }

/** Ask again when there's no answer yet, or the last one is 28 days old or more. */
export const CHECKIN_EVERY_DAYS = 28;

export function isReach(value: unknown): value is Reach {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 5;
}

export function reachLabel(reach: number): string {
  return REACH_LEVELS.find((level) => level.value === reach)?.label ?? "";
}

export function checkinDue(entries: FlexEntry[], today: string): boolean {
  const last = latest(entries);
  return !last || shiftDate(last.date, CHECKIN_EVERY_DAYS) <= today;
}

/** The day the next check-in opens (null when one is due now). */
export function nextCheckin(entries: FlexEntry[], today: string): string | null {
  const last = latest(entries);
  if (!last) return null;
  const next = shiftDate(last.date, CHECKIN_EVERY_DAYS);
  return next <= today ? null : next;
}

/** One answer per day (the newest wins), oldest first. */
export function mergeFlex(...lists: FlexEntry[][]): FlexEntry[] {
  const byDay = new Map<string, FlexEntry>();
  for (const list of lists) for (const entry of list) if (isReach(entry.reach) && realDay(entry.date)) byDay.set(entry.date, entry);
  return [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** How the reach changed from the first answer to the latest, in steps (positive = further). */
function realDay(date: unknown): date is string {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

export function reachChange(entries: FlexEntry[]): number {
  return entries.length < 2 ? 0 : entries[entries.length - 1].reach - entries[0].reach;
}

function latest(entries: FlexEntry[]): FlexEntry | undefined {
  return entries.reduce<FlexEntry | undefined>((best, entry) => (!best || entry.date > best.date ? entry : best), undefined);
}

// ---------- This phone (before signing in) ----------

export const FLEX_KEY = "rozfit-flex";

export function readLocalFlex(): FlexEntry[] {
  try { const raw = window.localStorage.getItem(FLEX_KEY); return raw ? mergeFlex(JSON.parse(raw) as FlexEntry[]) : []; } catch { return []; }
}

export function saveLocalFlex(entry: FlexEntry): FlexEntry[] {
  const next = mergeFlex(readLocalFlex(), [entry]).slice(-60);
  try { window.localStorage.setItem(FLEX_KEY, JSON.stringify(next)); } catch { /* kept for this visit only */ }
  return next;
}

/** The phone's answers for days the account has none (an answer already in the account wins). */
export function missingFlex(local: FlexEntry[], accountDates: Iterable<string>): FlexEntry[] {
  const have = new Set(accountDates);
  return mergeFlex(local).filter((entry) => !have.has(entry.date));
}
