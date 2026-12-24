"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { useState } from "react";
import { useFitTrack } from "@/components/app/fit-track-provider";
import { shortDate } from "@/lib/dates";
import { DEADLIFT_CHECKLIST, deadliftInfo, withDeadliftAccess } from "@/lib/deadlifts";
import { levelOf, type LevelRequirement } from "@/lib/levels";
import { saveOwnDeadliftConfirmation } from "@/lib/supabase-repository";

function useDeadliftInfo() {
  const { state, isDemo, currentDate } = useFitTrack();
  return deadliftInfo(state.profile, state.sessions, { signedIn: !isDemo, trainerLinked: Boolean(state.trainerLinked), today: currentDate });
}

/** What is done and what is left, ticked off like the level steps on the Progress page. */
function DeadliftSteps({ steps }: { steps: LevelRequirement[] }) {
  if (!steps.length) return null;
  return <ul className="level-reqs deadlift-steps" aria-label="Steps to open deadlifts">{steps.map((item) => <li key={item.label} className={item.met ? "met" : ""}>
    <span className="level-tick" aria-hidden="true">{item.met && <Check />}</span>
    <span>{item.label}</span>
    <strong>{item.needed === 1 ? (item.met ? "Yes" : "Not yet") : `${item.done} / ${item.needed}`}</strong>
  </li>)}</ul>;
}

/** In place of the steps of a locked deadlift (exercise guide, Rozi's card): why, and what is left. */
export function DeadliftLocked() {
  const { text, steps } = useDeadliftInfo();
  return <><p>{text}</p><DeadliftSteps steps={steps} /></>;
}

/** Settings → Safety rules: whether deadlifts are open, the way there, and the one-time confirmation (2026-12-24). */
export function DeadliftSetting() {
  const { state, getState, updateState, browserClient, currentDate, setNotice } = useFitTrack();
  const profile = state.profile;
  const [open, setOpen] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { status, text, steps } = useDeadliftInfo();
  // Intermediate earns the light ones; Advanced and Pro confirm what they already know.
  const earned = levelOf(profile) === "intermediate";

  async function save(confirmedOn: string | null) {
    if (!browserClient || busy) return;
    setBusy(true);
    setError("");
    try {
      await saveOwnDeadliftConfirmation(browserClient, profile.id, confirmedOn);
      const current = getState();
      updateState({ ...current, profile: withDeadliftAccess({ ...current.profile, deadliftConfirmedOn: confirmedOn ?? undefined }, current.profile.deadliftBy === "trainer", Boolean(current.trainerLinked), currentDate) });
      setOpen(false);
      setAgreed(false);
      setNotice(confirmedOn ? "Deadlifts are unlocked. Your first one starts light." : "Deadlifts are locked again. Your saved workouts stay.");
    } catch {
      setError("That could not be saved. Nothing changed. Please try again.");
    } finally { setBusy(false); }
  }

  return (
    <div className="deadlift-setting">
      <div className="settings-row">
        <div><strong>Deadlift movements</strong><small>{status === "self" && profile.deadliftConfirmedOn ? `Unlocked by you on ${shortDate(profile.deadliftConfirmedOn)}. ` : ""}{text}</small></div>
        {status === "sign_in" ? <Link className="button button-subtle small" href="/sign-in">Sign in</Link>
          : status === "self" ? <button type="button" className="button button-subtle small" disabled={busy} onClick={() => void save(null)}>Lock again</button>
          : status === "can_unlock" ? !open && <button type="button" className="button button-subtle small" onClick={() => setOpen(true)}>Unlock</button>
          : <span className={`settings-status ${status === "trainer" ? "ok" : ""}`}>{status === "trainer" ? "Approved" : "Locked"}</span>}
      </div>
      <DeadliftSteps steps={steps} />
      {status === "can_unlock" && open && <div className="deadlift-confirm">
        <strong>Every rep, every time</strong>
        <ul>{DEADLIFT_CHECKLIST.map((line) => <li key={line}>{line}</li>)}</ul>
        <p>RozFit can’t see your form. If you’re not sure, ask a trainer to check it first.</p>
        <label><input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} /> <span>{earned ? "I’ll start light, and I have no back pain now." : "I’ve done deadlifts before and I have no back pain now."}</span></label>
        <div className="deadlift-buttons">
          <button type="button" className="button button-primary" disabled={!agreed || busy} onClick={() => void save(currentDate)}>{busy ? "Saving…" : earned ? "Unlock light deadlifts" : "Unlock deadlifts"}</button>
          <button type="button" className="button button-subtle" disabled={busy} onClick={() => { setOpen(false); setAgreed(false); }}>Not now</button>
        </div>
      </div>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}
