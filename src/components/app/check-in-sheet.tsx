"use client";

import { ArrowRight } from "lucide-react";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { careOf } from "@/lib/care";
import type { CheckIn } from "@/lib/types";
import { Scale } from "@/components/ui/scale";
import { SheetGrip } from "@/components/ui/sheet-grip";
import { useFitTrack } from "./fit-track-provider";
import { HealthQuestions } from "./health-questions";
import { RoziEnergy } from "./rozi";
import { DEFAULT_CHECK_IN } from "./use-workout-day";
import { useScrollLock } from "./use-scroll-lock";

/** Before you begin: one slider and one pain box, over the Train page (it was a page of its own until 2026-12-25). */
export function CheckInSheet({ checkIn, note, error, onChange, onBegin, onClose }: { checkIn: CheckIn; note?: string; error: string; onChange: (patch: Partial<CheckIn>) => void; onBegin: () => void; onClose: () => void }) {
  useScrollLock();
  const { care, figure, planningProfile, currentDate } = useFitTrack();
  const { needsDoctorAnswer } = careOf(planningProfile, currentDate);
  const [asked, setAsked] = useState(false);
  const health = useRef<HTMLDetailsElement>(null);
  function begin() {
    if (!needsDoctorAnswer) { onBegin(); return; }
    setAsked(true);
    if (health.current) health.current.open = true;
    health.current?.querySelector(".care-doctor")?.scrollIntoView({ block: "center" });
  }
  const problem = asked && needsDoctorAnswer ? "First answer: did your doctor say exercise is okay?" : error;
  // Never hides an answer that changes the plan: "Add more" opens by itself when something in it was already set.
  const more = checkIn.soreness !== DEFAULT_CHECK_IN.soreness || checkIn.recovery !== DEFAULT_CHECK_IN.recovery || Boolean(checkIn.note);
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="checkin-title" onClick={onClose}>
      <section className="modal chat-sheet checkin-sheet" onClick={(event) => event.stopPropagation()}>
        <SheetGrip onClose={onClose} />
        <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>×</button>
        <RoziEnergy heading={<h2 id="checkin-title">How’s your energy?</h2>} value={checkIn.energy} onChange={(energy) => onChange({ energy })} />
        <label className="flow-check"><input type="checkbox" checked={checkIn.pain} onChange={(event) => onChange({ pain: event.target.checked })} /><span><strong>I have pain or an injury</strong><small>Today switches to gentle recovery</small></span></label>
        {checkIn.pain && <>
          <label className="field-label">Where, or what feels uncomfortable?<textarea value={checkIn.discomfort} maxLength={1000} rows={2} placeholder="Optional details" onChange={(event) => onChange({ discomfort: event.target.value })} /></label>
          <p className="safety-note" role="note">Stop anything that causes pain. If pain is new, severe, persists, or limits normal activity, see an appropriate health professional.</p>
        </>}
        <details className="progress-more" ref={(node) => { health.current = node; if (node && (care.pregnant || care.condition) && care.doctorOk !== true) node.open = true; }}>
          <summary>{figure === "male" ? "A health condition?" : "Pregnant, or a health condition?"}</summary>
          <HealthQuestions />
        </details>
        {/* Optional: the defaults (no soreness, partly recovered) are what most people leave. */}
        <details className="progress-more" ref={(node) => { if (node && more) node.open = true; }}>
          <summary>Sore or tired? Add more</summary>
          <Scale label="Any muscle soreness?" low="None" high="Very sore" value={checkIn.soreness} onChange={(soreness) => onChange({ soreness })} />
          <Scale label="How recovered do you feel?" low="Not at all" high="Fully" value={checkIn.recovery} onChange={(recovery) => onChange({ recovery })} />
          <label className="field-label">Anything else to note?<textarea value={checkIn.note} maxLength={2000} rows={2} placeholder="Optional" onChange={(event) => onChange({ note: event.target.value })} /></label>
        </details>
        {note && <p className="flow-note">{note}</p>}
        <div className="checkin-go">
          {problem && <p role="alert" className="form-error">{problem}</p>}
          <button type="button" className="button button-primary live-next" onClick={begin}><span>Begin workout</span><i aria-hidden="true"><ArrowRight /></i></button>
        </div>
      </section>
    </div>,
    document.body,
  );
}
