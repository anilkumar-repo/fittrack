"use client";

import Link from "next/link";
import { useEffect, useId, useRef } from "react";
import { askNormalPlan, careOf, healthChange } from "@/lib/care";
import { useFitTrack } from "./fit-track-provider";

function CareSwitch({ label, note, on, onChange }: { label: string; note?: string; on: boolean; onChange: (on: boolean) => void }) {
  return <div className="settings-toggle-row">
    <span><strong>{label}</strong>{note && <small>{note}</small>}</span>
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={`toggle ${on ? "on" : ""}`} onClick={() => onChange(!on)}><span /></button>
  </div>;
}

/** "Pregnant, or a health condition?": two switches, then what the doctor said. Used in the check-in and in Settings. */
export function HealthQuestions() {
  const { care, setCare, planningProfile, currentDate, figure } = useFitTrack();
  const now = careOf(planningProfile, currentDate);
  const question = useId();
  const doctor = useRef<HTMLDivElement>(null);
  // The question appears under the switches, where the check-in's button covers it.
  useEffect(() => { if (now.needsDoctorAnswer) doctor.current?.scrollIntoView({ block: "center" }); }, [now.needsDoctorAnswer]);
  return <div className="care-questions">
    {/* The pregnancy switch is only for women's figures (2026-12-01), the same one as in Yoga. */}
    {figure !== "male" && <CareSwitch label="I’m pregnant" on={care.pregnant === true} onChange={(pregnant) => setCare(healthChange(care, { pregnant }))} />}
    <CareSwitch label="I have a health condition" note="Such as heart, blood pressure, joint or breathing problems, or a recent operation." on={care.condition === true} onChange={(condition) => setCare(healthChange(care, { condition }))} />
    {now.health && <div className="care-doctor" ref={doctor}>
      <p id={question}><strong>Did your doctor say exercise is okay?</strong></p>
      <div className="segmented" role="group" aria-labelledby={question}>
        <button type="button" className={care.doctorOk === true ? "selected" : ""} aria-pressed={care.doctorOk === true} onClick={() => setCare({ doctorOk: true })}>Yes</button>
        <button type="button" className={care.doctorOk === false ? "selected" : ""} aria-pressed={care.doctorOk === false} onClick={() => setCare({ doctorOk: false })}>Not yet</button>
      </div>
      <small>{care.doctorOk === true ? `You get the gentle plan${now.pregnant ? ", without moves lying on your back or tummy" : ""}.` : care.doctorOk === false ? "You get the easy recovery session until your doctor says yes." : "Your plan depends on this answer."}</small>
    </div>}
    <small>Kept on this phone only. Trainers and Rozi AI don’t see your answers.</small>
  </div>;
}

/** Settings: the gentle plan on or off, and the health questions. */
export function CareSettings() {
  const { setCare, planningProfile, currentDate } = useFitTrack();
  const now = careOf(planningProfile, currentDate);
  return <article className="panel settings-group">
    <h3>Gentle plan and health</h3>
    {now.health
      ? <div className="settings-row"><div><strong>Gentle plan</strong><small>Decided by your health answers below.</small></div><span className="settings-status ok">{now.mode === "wait" ? "Easy days" : "On"}</span></div>
      : <CareSwitch label="Gentle plan" note="At most 2 sets, longer rests and easier moves. It comes on by itself for beginners aged 65 and over." on={now.mode === "gentle"} onChange={(gentle) => setCare({ gentle })} />}
    <HealthQuestions />
  </article>;
}

/** On Train: what is different about this person's plan, and after four weeks the question about the normal plan. */
export function CareNote({ ownRoutine }: { ownRoutine: boolean }) {
  const { planningProfile, currentDate, setCare } = useFitTrack();
  const now = careOf(planningProfile, currentDate);
  if (!now.key) return null;
  if (askNormalPlan(planningProfile, currentDate)) return <div className="care-note" role="group" aria-label="Your plan">
    <strong>Ready for the normal plan?</strong>
    <p>You’ve had the gentle plan for 4 weeks. The normal plan has more sets and harder moves. You can change back in Settings.</p>
    <div className="care-note-answers">
      <button type="button" className="button button-primary small" onClick={() => setCare({ gentle: false })}>Yes, normal plan</button>
      <button type="button" className="button button-subtle small" onClick={() => setCare({ gentleSince: currentDate })}>Stay gentle</button>
    </div>
  </div>;
  return <div className="care-note">
    {now.mode === "wait" && <p><strong>Easy days only,</strong> until your doctor says exercise is okay.</p>}
    {now.mode === "gentle" && !ownRoutine && <p><strong>Gentle plan:</strong> at most 2 sets, longer rests, easier moves.{now.pregnant ? " No moves lying on your back or tummy." : ""}</p>}
    {now.mode === "gentle" && ownRoutine && <p><strong>Your own routine is not changed.</strong> Keep it easy{now.pregnant ? " and skip moves lying on your back or tummy" : ""}.</p>}
    {now.health && <p>Stop and call your doctor if you feel dizzy, have chest pain or trouble breathing{now.pregnant ? ", or have bleeding, fluid leaking or tummy pain" : ""}.</p>}
    {now.minor && <p><strong>Under 18:</strong> learn the move first, never test your maximum, and train with an adult nearby.</p>}
    {now.mode !== "normal" && <Link href="/settings?section=safety">Change this</Link>}
  </div>;
}
