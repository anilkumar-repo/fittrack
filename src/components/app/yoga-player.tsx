"use client";

/* eslint-disable @next/next/no-img-element -- static pose and Rozi pictures, sized by CSS */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronLeft, Pause, Play, Send, SkipForward, Volume2, VolumeX, X } from "lucide-react";
import { PostYogaSheet } from "@/components/screens/feed-screen";
import { Button } from "@/components/ui/button";
import { cueText, flowMinutes, poseVideo, yogaPose, type BreathPattern, type YogaBody, type YogaFlow } from "@/lib/yoga";
import { useScrollLock } from "./use-scroll-lock";
import { useClosing } from "./use-closing";
import { canSpeak, primeSpeech, readVoice, saveVoice, speak, stopSpeaking } from "@/lib/voice";
import { useFitTrack } from "./fit-track-provider";
import { preloadYogaFrames, YogaPicture } from "./yoga-picture";

const GET_READY = 5;

/** A soft two-note chime between poses (Web Audio; plays only after the person has tapped, as browsers require). */
function chime(context: AudioContext | null) {
  if (!context) return;
  const now = context.currentTime;
  for (const [delay, frequency] of [[0, 660], [0.18, 880]] as const) {
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = "sine";
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0, now + delay);
    gain.gain.linearRampToValueAtTime(0.12, now + delay + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.9);
    osc.connect(gain).connect(context.destination);
    osc.start(now + delay);
    osc.stop(now + delay + 1);
  }
}

/** Keeps the screen on while a flow or breathing session runs (where the browser allows it). */
function useWakeLock() {
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> } };
    void nav.wakeLock?.request("screen").then((got) => { lock = got; }).catch(() => undefined);
    return () => { void lock?.release().catch(() => undefined); };
  }, []);
}

/**
 * Voice cues (Phase 4): on/off on this phone, hidden when the browser has no voice. Speech stops whenever the player
 * closes. Turning it on happens in a tap: iPhone only lets a page speak when speech starts inside a tap, so turning it
 * on says the current cue right then (`sayNow`), not a moment later (2026-12-01 fix: unmuting stayed silent).
 */
function useVoice(sayNow: () => void) {
  const [voice, setVoice] = useState(false);
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => { setAvailable(canSpeak()); setVoice(canSpeak() && readVoice()); }, 0);
    return () => { window.clearTimeout(timer); stopSpeaking(); };
  }, []);
  const toggle = useCallback(() => {
    const on = !voice;
    if (on) sayNow(); else stopSpeaking();
    saveVoice(on);
    setVoice(on);
  }, [voice, sayNow]);
  return { voice, available, toggle };
}

function VoiceToggle({ voice, available, toggle }: ReturnType<typeof useVoice>) {
  if (!available) return null;
  return <button type="button" className="icon-button" aria-pressed={voice} aria-label={voice ? "Turn voice cues off" : "Turn voice cues on"} onClick={toggle}>{voice ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}</button>;
}

/**
 * Yoga flow player (Phase 1): one pose at a time with its picture, a 5 s "get ready", then the hold counting down;
 * a soft chime between poses. "Easier version" is one tap away. Pain means stop: a button ends the flow gently.
 */
export function YogaPlayer({ flow, body, date, onClose }: { flow: YogaFlow; body: YogaBody; date: string; onClose: (finished: boolean) => void }) {
  const steps = flow.steps;
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"ready" | "hold">("ready");
  const [left, setLeft] = useState(GET_READY);
  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState(false);
  // Yoga Phase 3: "Post to feed" shows once the finished flow is in the account (the database checks it).
  const [synced, setSynced] = useState(false);
  const [posting, setPosting] = useState(false);
  const [easier, setEasier] = useState(false);
  const [stoppedForPain, setStoppedForPain] = useState(false);
  const endsAt = useRef(0);
  const remaining = useRef(0);
  const audio = useRef<AudioContext | null>(null);
  const step = steps[index];
  const pose = step ? yogaPose(step.pose) : undefined;
  const minutes = useMemo(() => flowMinutes(flow), [flow]);
  const { recordYoga } = useFitTrack();
  const [closing, close] = useClosing(onClose);
  const spokenFor = useRef("");
  const sayNow = useCallback(() => {
    if (!step) { primeSpeech(); return; }
    spokenFor.current = `${index}-${easier}`;
    speak(cueText({ step, previous: steps[index - 1], last: index === steps.length - 1, easier }));
  }, [step, steps, index, easier]);
  const voiceControl = useVoice(sayNow);
  const { voice } = voiceControl;
  useScrollLock();
  useWakeLock();

  // The next pose's moving picture loads during this one (Phase 4).
  useEffect(() => { const upcoming = steps[index + 1]; if (upcoming) preloadYogaFrames(upcoming.pose, body); }, [steps, index, body]);

  // One spoken cue as each pose starts (and again if "Easier version" is chosen), a moment after the chime.
  useEffect(() => {
    if (!voice || finished || paused || !step) return;
    const key = `${index}-${easier}`;
    if (spokenFor.current === key) return;
    spokenFor.current = key;
    const text = cueText({ step, previous: steps[index - 1], last: index === steps.length - 1, easier });
    const timer = window.setTimeout(() => speak(text), 400);
    return () => window.clearTimeout(timer);
  }, [voice, finished, paused, step, steps, index, easier]);

  const start = useCallback((next: "ready" | "hold", seconds: number) => {
    setPhase(next);
    setLeft(seconds);
    endsAt.current = Date.now() + seconds * 1000;
  }, []);

  const goTo = useCallback((next: number) => {
    stopSpeaking();
    chime(audio.current);
    if (next >= steps.length) { setFinished(true); void recordYoga(flow.id, minutes, date).then(setSynced); return; }
    setIndex(Math.max(0, next));
    setEasier(false);
    setPaused(false);
    start("ready", GET_READY);
  }, [steps.length, flow.id, minutes, date, start, recordYoga]);

  useEffect(() => { endsAt.current = Date.now() + GET_READY * 1000; }, []);

  useEffect(() => {
    if (finished || paused || !step) return;
    const timer = window.setInterval(() => {
      const seconds = Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds > 0) return;
      if (phase === "ready") start("hold", step.seconds);
      else goTo(index + 1);
    }, 250);
    return () => window.clearInterval(timer);
  }, [finished, paused, step, phase, index, goTo, start]);

  // The chime needs a sound context made from a tap; the first tap anywhere in the player makes it.
  function wakeAudio() {
    if (audio.current) return;
    try { audio.current = new AudioContext(); } catch { audio.current = null; }
  }

  function togglePause() {
    if (!paused) stopSpeaking();
    else spokenFor.current = ""; // say the cue again after a pause
    if (paused) { endsAt.current = Date.now() + remaining.current; setPaused(false); }
    else { remaining.current = Math.max(0, endsAt.current - Date.now()); setPaused(true); }
  }

  if (typeof document === "undefined") return null;
  const total = phase === "hold" && step ? step.seconds : GET_READY;
  const ring = 2 * Math.PI * 52;
  const share = left / total;
  const next = steps[index + 1] ? yogaPose(steps[index + 1].pose) : undefined;

  return createPortal(
    <div className={`player-backdrop yoga-player ${closing ? "is-closing" : ""}`} role="dialog" aria-modal="true" aria-label={flow.title} onPointerDown={wakeAudio}>
      <section className="player-card">
        <header className="player-top">
          <button type="button" className="icon-button" aria-label="Close" onClick={() => { stopSpeaking(); close(finished); }}><X aria-hidden="true" /></button>
          <div className="player-bars" aria-hidden="true">{steps.map((_, i) => <span key={i} className={i < index || finished ? "done" : i === index ? "now" : ""} />)}</div>
          <span className="player-count">{finished ? steps.length : index + 1}/{steps.length}</span>
          <VoiceToggle {...voiceControl} />
        </header>

        {stoppedForPain ? (
          <div className="player-done">
            <img src="/rozi/yoga-bedtime.webp" alt="" width={160} height={160} />
            <h2>Good call to stop</h2>
            <p>Pain means stop. Rest, breathe slowly, and try a gentler flow another day. If pain is new, strong or getting worse, please see a health professional.</p>
            <button type="button" className="button button-primary full-width" onClick={() => close(false)}>Close</button>
          </div>
        ) : finished ? (
          <div className="player-done">
            <img src="/rozi/yoga-done.webp" alt="" width={180} height={180} />
            <h2>{flow.title} done</h2>
            <p>{minutes} calm minutes. Thank your body, and notice how you feel.</p>
            <button type="button" className="button button-primary full-width" onClick={() => close(true)}><Check aria-hidden="true" /> Done</button>
            {synced && <Button variant="glass" block icon={<Send aria-hidden="true" />} onClick={() => setPosting(true)}>Post to feed</Button>}
            {posting && <PostYogaSheet flowId={flow.id} title={flow.title} minutes={minutes} date={date} onClose={() => setPosting(false)} />}
          </div>
        ) : step && pose && <>
          <div className="player-picture yoga-picture">
            <YogaPicture key={index} poseId={pose.id} body={body} alt={pose.name} mode="intro" paused={paused} />
            {step.side && <span className="player-side">{step.side === "left" ? "Left side" : "Right side"}</span>}
            {/* Quick video check (2026-12-01): opens the pose's video in a new tab and pauses the flow meanwhile. */}
            <a className="player-video-play" href={poseVideo(pose).url} target="_blank" rel="noopener noreferrer" aria-label={`Watch a video of ${pose.name} (pauses the flow)`}
              onClick={() => { stopSpeaking(); if (!paused) togglePause(); }}><Play aria-hidden="true" /></a>
          </div>
          <div className="player-info">
            <h2>{pose.name}{pose.sanskrit && <small className="yoga-sanskrit">{pose.sanskrit}</small>}</h2>
            <p>{easier ? pose.easier : step.cue ?? pose.how[pose.how.length - 1]}</p>
            <small>{pose.breath}</small>
            <div className="yoga-player-links">
              <button type="button" className="text-button" aria-pressed={easier} onClick={() => setEasier((value) => !value)}>{easier ? "Show the full pose" : "Easier version"}</button>
              <button type="button" className="text-button yoga-pain" onClick={() => { stopSpeaking(); setStoppedForPain(true); setPaused(true); }}>It hurts · stop</button>
            </div>
          </div>
          <div className="player-clock">
            <div className={`player-ring ${phase === "ready" ? "ready" : ""}`}>
              <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" className="track" /><circle cx="60" cy="60" r="52" className="value" strokeDasharray={`${share * ring} ${ring}`} transform="rotate(-90 60 60)" /></svg>
              <span><strong>{left}</strong><small>{phase === "ready" ? "Get into it" : "Hold"}</small></span>
            </div>
            {next && <p className="yoga-next">Next: {next.name}</p>}
          </div>
          <div className="player-controls">
            <button type="button" className="icon-button" aria-label="Previous pose" disabled={index === 0} onClick={() => goTo(index - 1)}><ChevronLeft aria-hidden="true" /></button>
            <button type="button" className="button button-primary player-pause" onClick={togglePause}>{paused ? <><Play aria-hidden="true" /> Resume</> : <><Pause aria-hidden="true" /> Pause</>}</button>
            <button type="button" className="icon-button" aria-label="Skip" onClick={() => goTo(index + 1)}><SkipForward aria-hidden="true" /></button>
          </div>
        </>}
      </section>
    </div>,
    document.body,
  );
}

/**
 * Guided breathing (box or 4-7-8): Rozi breathes with you, his picture swelling on "Breathe in" and softening on
 * "Breathe out", with the words and a count. No video needed.
 */
export function BreathingPlayer({ pattern, onClose }: { pattern: BreathPattern; onClose: () => void }) {
  // One counter of elapsed seconds; the round, the phase and the seconds left all follow from it.
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const cycle = pattern.phases.reduce((total, item) => total + item.seconds, 0);
  const finished = elapsed >= cycle * pattern.rounds;
  const round = Math.min(pattern.rounds - 1, Math.floor(elapsed / cycle));
  let into = elapsed % cycle;
  let phaseIndex = 0;
  while (into >= pattern.phases[phaseIndex].seconds) { into -= pattern.phases[phaseIndex].seconds; phaseIndex++; }
  const phase = pattern.phases[phaseIndex];
  const left = phase.seconds - into;
  const spokenFor = useRef("");
  const sayNow = useCallback(() => { spokenFor.current = `${round}-${phaseIndex}`; speak(phase.label); }, [round, phaseIndex, phase.label]);
  const voiceControl = useVoice(sayNow);
  const { voice } = voiceControl;
  const [closing, close] = useClosing(onClose);
  useScrollLock();
  useWakeLock();

  // Says "Breathe in", "Hold" or "Breathe out" as each phase starts, so it works with eyes closed.
  useEffect(() => {
    if (!voice || paused || finished) return;
    const key = `${round}-${phaseIndex}`;
    if (spokenFor.current === key) return;
    spokenFor.current = key;
    speak(phase.label);
  }, [voice, paused, finished, round, phaseIndex, phase.label]);
  useEffect(() => { if (paused || finished) stopSpeaking(); }, [paused, finished]);

  useEffect(() => {
    if (paused || finished) return;
    const timer = window.setInterval(() => setElapsed((seconds) => seconds + 1), 1000);
    return () => window.clearInterval(timer);
  }, [paused, finished]);

  if (typeof document === "undefined") return null;
  const inhaling = phase.label === "Breathe in" || (phase.label === "Hold" && pattern.phases[phaseIndex - 1]?.label === "Breathe in");
  return createPortal(
    <div className={`player-backdrop yoga-player ${closing ? "is-closing" : ""}`} role="dialog" aria-modal="true" aria-label={pattern.title}>
      <section className="player-card breath-card">
        <header className="player-top">
          <button type="button" className="icon-button" aria-label="Close" onClick={() => { stopSpeaking(); close(); }}><X aria-hidden="true" /></button>
          <strong className="breath-title">{pattern.title}</strong>
          <span className="player-count">{finished ? pattern.rounds : round + 1}/{pattern.rounds}</span>
          <VoiceToggle {...voiceControl} />
        </header>
        {finished ? (
          <div className="player-done">
            <img src="/rozi/yoga-done.webp" alt="" width={180} height={180} />
            <h2>Nicely done</h2>
            <p>{pattern.rounds} calm rounds. Notice how your body feels now.</p>
            <button type="button" className="button button-primary full-width" onClick={() => close()}><Check aria-hidden="true" /> Done</button>
          </div>
        ) : <>
          <div className={`breath-rozi ${inhaling ? "in" : "out"}`} style={{ "--breath-time": `${phase.seconds}s` } as React.CSSProperties}>
            <span className="breath-ring" aria-hidden="true" />
            <img src={inhaling ? "/rozi/yoga-breathe-in.webp" : "/rozi/yoga-breathe-out.webp"} alt="" width={240} height={240} />
          </div>
          <div className="breath-words" aria-live="polite"><strong>{phase.label}</strong><span>{left}</span></div>
          <div className="player-controls">
            <button type="button" className="button button-primary player-pause" onClick={() => setPaused((value) => !value)}>{paused ? <><Play aria-hidden="true" /> Resume</> : <><Pause aria-hidden="true" /> Pause</>}</button>
          </div>
        </>}
      </section>
    </div>,
    document.body,
  );
}
