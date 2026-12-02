"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { RoziCard } from "@/lib/rozi-ai/cards";
import type { ActionStatus, RoziAction } from "@/lib/rozi-ai/actions/action-types";
import { actionView, minutesLeft } from "@/lib/rozi-ai/actions/action-view";
import { useRoziAction } from "./use-rozi-action";

/** What Rozi is doing; the chat header shows one face and one line for each. */
export type RoziMoodState = "ready" | "thinking" | "suggesting" | "saving" | "done" | "caring" | "problem";

/**
 * The latest known state of each action (from the server), shared by every card on the Rozi screen, so a card
 * reopened from an old chat shows what really happened rather than the state it was proposed in.
 */
export const RoziActionsContext = createContext<{ byId: Map<string, RoziAction>; remember: (action: RoziAction) => void; setMood: (mood: RoziMoodState) => void } | null>(null);

type CardAction = Extract<RoziCard, { type: "action" }>["action"];

/**
 * A change Rozi proposed (Level 3): what will change and why, with Approve / Reject. Status always comes from the
 * server: "Done" only after the server checked the change. Buttons lock while a tap is being handled, so a double tap
 * does nothing (the server refuses a second start anyway).
 */
export function RoziActionCard({ action }: { action: CardAction }) {
  const shared = useContext(RoziActionsContext);
  const { approve, reject } = useRoziAction();
  const latest = shared?.byId.get(action.id);
  const [status, setStatus] = useState<ActionStatus | "working">(latest?.status ?? action.status);
  const [problem, setProblem] = useState<string | null>(latest?.error ?? null);
  const [now, setNow] = useState(() => Date.now());

  // A newer state from the server (e.g. the history list loaded) wins, unless a tap is in progress.
  useEffect(() => {
    if (!latest || status === "working") return;
    const timer = window.setTimeout(() => { setStatus(latest.status); setProblem(latest.error); }, 0);
    return () => window.clearTimeout(timer);
  }, [latest, status]);

  // The expiry line counts down while the card waits.
  useEffect(() => {
    if (status !== "awaiting_approval") return;
    const tick = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(tick);
  }, [status]);

  const view = actionView(status, action.expiresAt, now);

  async function decide(kind: "approve" | "reject") {
    if (status !== "awaiting_approval") return;
    setStatus("working");
    setProblem(null);
    shared?.setMood("saving");
    const result = kind === "approve" ? await approve(action.id, action.payloadHash) : await reject(action.id);
    if (result.ok) {
      shared?.remember(result.action);
      setStatus(result.action.status);
      setProblem(result.action.error);
      shared?.setMood(result.action.status === "completed" ? "done" : result.action.status === "failed" ? "problem" : "ready");
    } else {
      shared?.setMood("problem");
      // The request didn't go through: nothing changed, the card can be tapped again.
      setStatus("awaiting_approval");
      setProblem(result.message);
    }
  }

  return (
    <section className={`rozi-card rozi-action tone-${view.tone}`} aria-label={`Proposed change: ${action.summary.title}`} aria-busy={view.tone === "working"}>
      <header>
        <span className={`rozi-action-tag tone-${view.tone}`} role="status">{view.label}</span>
        <small>{view.canDecide ? `Nothing changed yet · ${minutesLeft(action.expiresAt, now)} min left` : view.note}</small>
      </header>
      <strong className="rozi-action-title">{action.summary.title}</strong>
      {action.summary.why && <p className="rozi-action-why">{action.summary.why}</p>}
      {action.summary.changes.length > 0 && <ul className="rozi-action-changes">{action.summary.changes.map((change, index) => {
        // "Session length: 45 → 30 min": the old value is crossed out, the new one is bold.
        const [, label, before, after] = change.match(/^([^:]+): (.+) → (.+)$/) ?? [];
        return <li key={index}>{after ? <><span>{label}</span><s>{before}</s><span aria-hidden="true">→</span><b>{after}</b></> : <span>{change}</span>}</li>;
      })}</ul>}
      {problem && <p className="rozi-action-problem" role="alert">{problem}</p>}
      {view.canDecide && <div className="rozi-action-buttons">
        <button type="button" className="yes" onClick={() => void decide("approve")}>Approve</button>
        <button type="button" onClick={() => void decide("reject")}>Not now</button>
      </div>}
    </section>
  );
}
