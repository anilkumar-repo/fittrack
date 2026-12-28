"use client";

import { useBackClose } from "./use-back-close";
import { useScrollLock } from "./use-scroll-lock";
import { useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { BatteryLow, Bone, Briefcase, CalendarX, Check, Ellipsis, Plane, Thermometer, type LucideIcon } from "lucide-react";
import { dateLabel, todayHref } from "@/lib/dates";
import { lateLogSession, MISSED_REASONS, missedDaySession, validateMissedReason } from "@/lib/missed-days";
import { generateWorkout } from "@/lib/planner";
import type { MissedReason, WorkoutSession } from "@/lib/types";
import { sessionForDate, useFitTrack } from "./fit-track-provider";
import { Rozi } from "./rozi";

const REASON_ICONS: Record<MissedReason, LucideIcon> = { busy: Briefcase, unwell: Thermometer, tired: BatteryLow, sore: Bone, travel: Plane, forgot: CalendarX, other: Ellipsis };

/**
 * Asks why a planned training day was missed. Redesigned 2026-11-26: Rozi and the day side by side, "1 of 3" when
 * several days are waiting, and the reasons as an even grid of icon tiles (was a centred wrap of pills). It stays open until a reason is saved, so every missed day
 * has an honest answer the trainer can see. Oldest missed day first.
 * Since 2026-12-24 it first asks whether the day was missed at all: "I did it, forgot to log" opens that day's workout
 * for logging, once every waiting day is answered.
 * Since 2026-12-28 several waiting days are one question with one reason; "I trained on some of them" asks day by day.
 */
export function MissedDayPrompt({ dates }: { dates: string[] }) {
  const { state, currentDate, planningProfile, recordedSessions, trainerRuleSettings, recordMissedDays, upsertSession } = useFitTrack();
  const router = useRouter();
  useScrollLock();
  /** The day the person said they really missed; until then the two choices show. */
  const [missed, setMissed] = useState<string | null>(null);
  /** The first day they did but forgot to log. */
  const [toLog, setToLog] = useState<string | null>(null);
  const [reason, setReason] = useState<MissedReason | null>(null);
  const [note, setNote] = useState("");
  const [applyAll, setApplyAll] = useState(false);
  const [dayByDay, setDayByDay] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const date = dates[0];
  const more = dates.length - 1;
  const asking = missed !== date;
  const together = more > 0 && !dayByDay;
  const dayName = dateLabel(date, { weekday: "long", month: "short", day: "numeric" });

  const planFor = (day: string) => sessionForDate(state, day)?.plan
    ?? generateWorkout({ date: day, profile: planningProfile, sessions: recordedSessions, trainerRuleSettings, trainerRuleRevision: state.trainerRuleRevision ?? 1 });

  function logIt() {
    const plan = planFor(date);
    if (!plan) { setError("That day’s workout couldn’t be opened. Choose “I missed it” instead."); return; }
    const first = toLog ?? date;
    setToLog(first);
    setError("");
    // Kept on this phone at once and sent to the account in the background, like every set in the logger.
    void upsertSession(lateLogSession(date, plan, sessionForDate(state, date)?.id ?? (state.mode === "demo" ? `demo-${date}` : crypto.randomUUID())));
    if (!more) router.push(todayHref(first, currentDate));
  }

  function back() {
    setError("");
    if (asking) { setDayByDay(false); return; }
    setMissed(null);
    setApplyAll(false);
  }
  // The first question has to be answered, so Back only undoes a step inside it.
  useBackClose(back, !saving && (!asking || (dayByDay && more > 0)));

  async function save() {
    if (!reason) { setError("Choose a reason."); return; }
    const entry = { reason, note };
    const problems = validateMissedReason(entry);
    if (problems.length) { setError(problems[0]); return; }
    const sessions = (applyAll ? dates : [date]).flatMap((day): WorkoutSession[] => {
      const plan = planFor(day);
      return plan ? [missedDaySession(day, plan, entry, sessionForDate(state, day)?.id)] : [];
    });
    setSaving(true);
    setError("");
    const ok = await recordMissedDays(sessions);
    setSaving(false);
    if (!ok) { setError("Couldn’t save that. Check your connection and try again."); return; }
    if (toLog && (applyAll || !more)) router.push(todayHref(toLog, currentDate));
    setMissed(null);
    setReason(null);
    setNote("");
    setApplyAll(false);
  }

  // Rendered on the page body so it covers the navigation bars as well.
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="missed-backdrop">
      <section className="missed-dialog panel" role="dialog" aria-modal="true" aria-labelledby="missed-title" aria-describedby="missed-help">
        <header className="missed-head">
          <Rozi mood="care" size={72} priority />
          <div>
            {more > 0 && dayByDay && <span className="missed-step">Day 1 of {dates.length} to explain</span>}
            <h2 id="missed-title">{together ? asking ? `No workouts logged on ${dates.length} days` : `You missed ${dates.length} workouts` : asking ? `No workout logged for ${dayName}` : `You missed ${dayName}`}</h2>
            <p id="missed-help">{asking ? together ? `${dates.map((day) => dateLabel(day, { weekday: "short", day: "numeric" })).join(", ")}. Did you miss them, or train and forget to log?` : "Did you miss it, or train and forget to log it?" : "What happened? Your trainer sees this and can adjust your plan. No judgement."}</p>
          </div>
        </header>
        {error && <p className="missed-error" role="alert">{error}</p>}
        {asking ? <>
          {together
            ? <button type="button" className="button button-primary" onClick={() => { setMissed(date); setApplyAll(true); setError(""); }}>I missed them all</button>
            : <button type="button" className="button button-primary" onClick={logIt}>I did it, forgot to log</button>}
          {together
            ? <button type="button" className="button button-subtle" onClick={() => setDayByDay(true)}>I trained on some of them</button>
            : <button type="button" className="button button-subtle" onClick={() => { setMissed(date); setError(""); }}>I missed it</button>}
        </> : <>
          <MissedReasonPicker reason={reason} note={note} onReason={(value) => { setReason(value); setError(""); }} onNote={setNote} />
          {more > 0 && dayByDay && <label className="missed-all"><input type="checkbox" checked={applyAll} onChange={(event) => setApplyAll(event.target.checked)} /> Same reason for all {dates.length} missed days</label>}
          <button type="button" className="button button-primary" disabled={saving || !reason} onClick={save}>{saving ? "Saving…" : more > 0 && !applyAll ? "Save and next" : "Save reason"}</button>
          <button type="button" className="text-button" disabled={saving} onClick={back}>Back</button>
        </>}
      </section>
    </div>,
    document.body,
  );
}

/** The reasons as icon tiles, a note, and the pain warning: for a missed day and for skipping today. */
export function MissedReasonPicker({ reason, note, onReason, onNote }: { reason: MissedReason | null; note: string; onReason: (reason: MissedReason) => void; onNote: (note: string) => void }) {
  return <>
        <div className="missed-reasons" role="radiogroup" aria-label="Reason">
          {MISSED_REASONS.map((item) => {
            const Icon = REASON_ICONS[item.id];
            const picked = reason === item.id;
            return (
              <button key={item.id} type="button" role="radio" aria-checked={picked} className={`missed-tile ${picked ? "picked" : ""}`} onClick={() => onReason(item.id)}>
                <span className="missed-icon"><Icon aria-hidden="true" /></span>
                <span className="missed-label">{item.label}</span>
                {picked && <span className="missed-tick"><Check aria-hidden="true" /></span>}
              </button>
            );
          })}
        </div>
        <label className="missed-note">
          {reason === "other" ? "What happened? (required)" : "Anything to add? (optional)"}
          <textarea rows={2} maxLength={300} value={note} onChange={(event) => onNote(event.target.value)} placeholder={reason === "sore" ? "Where does it hurt, and how much?" : "A short note for your trainer"} />
        </label>
        {reason === "sore" && <p className="missed-safety">If pain is new, severe or getting worse, please see a health professional before training.</p>}
  </>;
}
