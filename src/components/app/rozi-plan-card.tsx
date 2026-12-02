"use client";

import { useContext, useState } from "react";
import Link from "next/link";
import type { RoziPlan } from "@/lib/rozi-plan";
import { getExerciseDefinition } from "@/lib/templates";
import { RoziActionsContext } from "./rozi-action-card";

type Choice = "start" | "save";
/** What happened, in words; `ok` only after the save was confirmed. */
export interface PlanOutcome { ok: boolean; note: string; /** Something may have been saved: no "Nothing was changed", and no second try that could save it twice. */ unsure?: boolean; href?: string; link?: string }

/**
 * A workout Rozi made. Nothing is saved until the person picks an option AND confirms it; "Done" shows only after the
 * save was checked.
 */
export function RoziPlanCard({ plan, reopened = false, startNote, onChoose }: { plan: RoziPlan; /** From an earlier chat: what happened to it then is not known. */ reopened?: boolean; startNote: string; onChoose: (choice: Choice) => Promise<PlanOutcome> }) {
  const setMood = useContext(RoziActionsContext)?.setMood;
  const [choice, setChoice] = useState<Choice | null>(null);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<PlanOutcome | null>(null);
  async function confirm() {
    if (!choice || busy) return;
    setBusy(true);
    setMood?.("saving");
    const result = await onChoose(choice);
    setMood?.(result.ok ? "done" : "problem");
    setOutcome(result);
    setBusy(false);
    if (!result.ok) setChoice(null);
  }
  const tone = busy ? "working" : outcome ? (outcome.ok ? "done" : "problem") : "waiting";
  return (
    <section className={`rozi-card rozi-action tone-${tone}`} aria-label={`Suggested workout: ${plan.routine.name}`} aria-busy={busy}>
      <header>
        <span className={`rozi-action-tag tone-${tone}`} role="status">{busy ? "Saving…" : outcome ? (outcome.ok ? "Done" : outcome.unsure ? "Not confirmed" : "Didn’t work") : "Suggestion"}</span>
        <small>{busy ? "Saving and checking" : outcome ? (outcome.ok ? "Saved and checked" : outcome.unsure ? "Please check" : "Nothing was changed") : reopened ? "From an earlier chat" : "Nothing changed yet"}</small>
      </header>
      <strong className="rozi-action-title">{plan.routine.name.replace(" · by Rozi", "")}</strong>
      <ul className="rozi-action-changes">{plan.routine.exercises.map((item) => <li key={item.exerciseId}><span>{getExerciseDefinition(item.exerciseId)?.name ?? "Exercise"}</span><b>{item.sets} × {item.reps}</b></li>)}</ul>
      {outcome && <p className={outcome.ok ? "rozi-action-why" : "rozi-action-problem"} role={outcome.ok ? undefined : "alert"}>{outcome.note}</p>}
      {(outcome?.ok || outcome?.unsure) && outcome.href && <Link href={outcome.href} className="chat-link">{outcome.link}</Link>}
      {!outcome?.ok && !outcome?.unsure && !busy && (choice
        ? <>
          <p className="rozi-action-why">{choice === "start" ? startNote : "Save this to My routines?"}</p>
          <div className="rozi-action-buttons"><button type="button" className="yes" onClick={() => void confirm()}>{choice === "start" ? "Yes, use it today" : "Yes, save it"}</button><button type="button" onClick={() => setChoice(null)}>Not now</button></div>
        </>
        : <div className="rozi-action-buttons"><button type="button" className="yes" onClick={() => setChoice("start")}>Use it today</button><button type="button" onClick={() => setChoice("save")}>Save as routine</button></div>)}
    </section>
  );
}
