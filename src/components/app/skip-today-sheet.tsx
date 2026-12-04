"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { missedDaySession, skipStreakNote, validateMissedReason } from "@/lib/missed-days";
import type { MissedReason, WorkoutSession } from "@/lib/types";
import { useFitTrack } from "./fit-track-provider";
import { MissedReasonPicker } from "./missed-day-prompt";
import { useScrollLock } from "./use-scroll-lock";
import { SheetGrip } from "@/components/ui/sheet-grip";

/**
 * Skip today (2026-12-04): the same reasons as a missed day, saved the same way (status "skipped" with the reason).
 * The workout moves on to the next training day; the streak follows the missed-day rules.
 */
export function SkipTodaySheet({ date, session, plan, onClose }: { date: string; session: WorkoutSession | undefined; plan: WorkoutSession["plan"]; onClose: () => void }) {
  const { recordMissedDays } = useFitTrack();
  useScrollLock();
  const [reason, setReason] = useState<MissedReason | null>(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function skip() {
    if (!reason) { setError("Choose a reason."); return; }
    const problems = validateMissedReason({ reason, note });
    if (problems.length) { setError(problems[0]); return; }
    setSaving(true);
    setError("");
    const ok = await recordMissedDays([missedDaySession(date, plan, { reason, note }, session?.id)]);
    setSaving(false);
    if (ok) onClose();
    else setError("Couldn’t save that. Check your connection and try again.");
  }

  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="skip-title" onClick={onClose}>
      <section className="modal chat-sheet skip-sheet" onClick={(event) => event.stopPropagation()}>
        <SheetGrip onClose={onClose} />
        <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>×</button>
        <h2 id="skip-title">Skip today?</h2>
        <p className="card-note">{plan.title.split(" · ")[0]} moves to your next training day. Why are you skipping?</p>
        <MissedReasonPicker reason={reason} note={note} onReason={(value) => { setReason(value); setError(""); }} onNote={setNote} />
        {reason && <p className="card-note">{skipStreakNote(reason)}</p>}
        {error && <p className="missed-error" role="alert">{error}</p>}
        <button type="button" className="button button-primary" disabled={saving || !reason} onClick={() => void skip()}>{saving ? "Saving…" : "Skip today"}</button>
      </section>
    </div>,
    document.body,
  );
}
