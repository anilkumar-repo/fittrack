"use client";

import { useBackClose } from "./use-back-close";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight } from "lucide-react";
import type { RoziMood } from "@/lib/rozi";
import { Rozi } from "./rozi";

const TOUR_KEY = "rozfit-tour-done";
const REPLAY_EVENT = "rozfit-replay-tour";

/** Three cards (2026-12-22; it was seven): where to start, who to ask, where settings are. `target` gets the highlight ring. */
const STEPS: Array<{ target?: string; mood: RoziMood; title: string; text: string }> = [
  { target: '.mobile-nav a[href="/"], .side-nav a[href="/"]', mood: "hello", title: "Hi, I’m Rozi! Start here", text: "Today has your workout, your streak and your week. Open it first, every day." },
  { target: '.mobile-nav a[href="/rozi"], .side-nav a[href="/rozi"]', mood: "chat-hello", title: "Ask me", text: "Ask about your training. I can plan a workout, explain your plan, or suggest changes for you to approve." },
  { target: 'a.round-avatar[href="/profile"], .topbar-actions a[href="/profile"]', mood: "signin", title: "You", text: "Tap your picture for your profile. The ☰ there holds your plan, reminders, theme and the rest." },
];

export function tourDone(): boolean {
  try { return window.localStorage.getItem(TOUR_KEY) === "1"; } catch { return true; }
}

/** Starts the tour again (from Settings). */
export function replayTour() {
  try { window.localStorage.removeItem(TOUR_KEY); } catch { /* still replays this time */ }
  window.dispatchEvent(new Event(REPLAY_EVENT));
}

/** A short first-time tour of the dock, shown once after sign-up. The matching button is highlighted. */
export function TourGuide({ blocked }: { blocked: boolean }) {
  const [step, setStep] = useState<number | null>(null);

  useEffect(() => {
    const open = () => setStep(0);
    const timer = window.setTimeout(() => { if (!tourDone()) open(); }, 600);
    window.addEventListener(REPLAY_EVENT, open);
    return () => { window.clearTimeout(timer); window.removeEventListener(REPLAY_EVENT, open); };
  }, []);

  const current = step === null ? null : STEPS[step];

  useEffect(() => {
    if (!current?.target) return;
    const links = [...document.querySelectorAll<HTMLElement>(current.target)];
    links.forEach((link) => link.classList.add("tour-highlight"));
    return () => links.forEach((link) => link.classList.remove("tour-highlight"));
  }, [current]);

  function close() {
    try { window.localStorage.setItem(TOUR_KEY, "1"); } catch { /* the tour may show again next time */ }
    setStep(null);
  }
  useBackClose(close, step !== null && !blocked);

  if (step === null || !current || blocked || typeof document === "undefined") return null;

  const last = step === STEPS.length - 1;

  return createPortal(
    <div className="tour-backdrop" onClick={close}>
      <section key={step} className="tour-card panel" role="dialog" aria-modal="true" aria-labelledby="tour-title" onClick={(event) => event.stopPropagation()}>
        <Rozi key={current.mood} mood={current.mood} size={104} eager />
        <h2 id="tour-title">{current.title}</h2>
        <p>{current.text}</p>
        <div className="tour-dots" aria-hidden="true">{STEPS.map((item, index) => <span key={item.title} className={index === step ? "on" : ""} />)}</div>
        <div className="tour-actions">
          <button type="button" className="text-button" onClick={close}>{last ? "" : "Skip"}</button>
          <button type="button" className="button button-primary" onClick={() => (last ? close() : setStep(step + 1))}>{last ? "Let’s go!" : "Next"} <ArrowRight aria-hidden="true" /></button>
        </div>
        <span className="sr-only" aria-live="polite">Step {step + 1} of {STEPS.length}</span>
      </section>
    </div>,
    document.body,
  );
}
