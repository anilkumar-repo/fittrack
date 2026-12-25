"use client";

/* eslint-disable @next/next/no-img-element -- static pose and Rozi pictures, sized by CSS */
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTodaysYoga } from "@/components/app/yoga-suggestion";
import { YogaPicture } from "@/components/app/yoga-picture";
import { GooeySearch } from "@/components/ui/gooey-search";
import { ArrowRight, Bookmark, Clock, Play, ShieldAlert, Sparkles, Trash2, Wind, X } from "lucide-react";
import { useFitTrack } from "@/components/app/fit-track-provider";
import { BreathingPlayer, YogaPlayer } from "@/components/app/yoga-player";
import { SheetGrip } from "@/components/ui/sheet-grip";
import { useScrollLock } from "@/components/app/use-scroll-lock";
import { useClosing } from "@/components/app/use-closing";
import {
  BREATH_PATTERNS, poseVideo, CHALLENGE_DAYS, challengeFlow, challengeProgress, CAUTION_LABELS, GOAL_LABELS, GROUP_LABELS, YOGA_FLOWS, YOGA_POSES, flowMinutes, posePicture, readPregnant, safeFlow,
  savePregnant, yogaBody, cleanFlowTitle, decodeFlowSteps, deleteMyFlow, readMyFlows, saveMyFlow, yogaPose, type SavedFlow, type BreathPattern, type YogaFlow, type YogaGroup, type YogaPose,
} from "@/lib/yoga";

const FLOW_ROZI: Record<YogaFlow["goal"], string> = { wake: "/rozi/yoga-tree.webp", desk: "/rozi/yoga-breathe-in.webp", hips: "/rozi/yoga-done.webp", full: "/rozi/yoga-challenge.webp", bed: "/rozi/yoga-bedtime.webp" };
const TIME_FILTERS = [0, 5, 10, 20] as const;
const GROUPS: Array<YogaGroup | "all"> = ["all", "standing", "kneeling", "front", "seated", "back"];
const SAFETY_SEEN_KEY = "rozfit-yoga-safety-seen";

/**
 * Yoga tab (Phase 1, 2026-11-26; docs/YOGA_PLAN.md). Its own space, separate from Stretch & mobility:
 * a calm header with Rozi, breathing, ready-made flows (filter by time), and the pose library.
 * Pictures follow the person's figure setting (male, or female for female and neutral).
 */
export function YogaScreen() {
  const { currentDate, figure, yogaLog } = useFitTrack();
  const body = yogaBody(figure);
  const [minutes, setMinutes] = useState<(typeof TIME_FILTERS)[number]>(0);
  const [group, setGroup] = useState<YogaGroup | "all">("all");
  const [query, setQuery] = useState("");
  const [pregnantSetting, setPregnant] = useState(false);
  // The pregnancy option is only for women's figures (2026-12-01): hidden, and ignored, when the figure is male.
  const canBePregnant = figure !== "male";
  const pregnant = canBePregnant && pregnantSetting;
  const [safetySeen, setSafetySeen] = useState(true);
  const [flow, setFlow] = useState<YogaFlow | null>(null);
  const [breath, setBreath] = useState<BreathPattern | null>(null);
  const [pose, setPose] = useState<YogaPose | null>(null);
  const [preview, setPreview] = useState<YogaFlow | null>(null);
  const [myFlows, setMyFlows] = useState<SavedFlow[]>([]);
  const params = useSearchParams();
  const router = useRouter();

  // Opened from Rozi's suggestion (?flow=… or ?breath=…): start it straight away, then tidy the address.
  useEffect(() => {
    const flowId = params.get("flow");
    const breathId = params.get("breath");
    const custom = params.get("custom");
    if (!flowId && !breathId && !custom) return;
    const timer = window.setTimeout(() => {
      // A flow Rozi made (?custom=…&title=…): checked strictly, then shown as a preview to start or save.
      const steps = decodeFlowSteps(custom);
      if (steps) setPreview({ id: "rozi-custom", title: cleanFlowTitle(params.get("title")), goal: "full", level: "beginner", blurb: "A flow Rozi made for you.", steps });
      const found = flowId ? YOGA_FLOWS.find((item) => item.id === flowId) : undefined;
      if (found) setFlow(safeFlow(found, figure !== "male" && readPregnant()));
      const pattern = breathId ? BREATH_PATTERNS.find((item) => item.id === breathId) : undefined;
      if (pattern) setBreath(pattern);
      router.replace("/yoga", { scroll: false });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [params, router, figure]);

  // Device-only settings load after the first paint (the server can't read them).
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPregnant(readPregnant());
      try { setSafetySeen(window.localStorage.getItem(SAFETY_SEEN_KEY) === "1"); } catch { setSafetySeen(false); }
      setMyFlows(readMyFlows());
    }, 0);
    return () => window.clearTimeout(timer);
  }, [currentDate]);

  const flows = useMemo(() => YOGA_FLOWS.map((item) => safeFlow(item, pregnant))
    .filter((item) => !minutes || Math.abs(flowMinutes(item) - minutes) <= (minutes === 20 ? 5 : 2)), [minutes, pregnant]);
  const poses = useMemo(() => {
    const words = query.trim().toLowerCase();
    return YOGA_POSES.filter((item) => (group === "all" || item.group === group)
      && (!pregnant || !item.avoid.includes("pregnancy"))
      && (!words || `${item.name} ${item.sanskrit ?? ""} ${item.targets.join(" ")}`.toLowerCase().includes(words)));
  }, [group, query, pregnant]);

  return (
    <section className="yoga-page">
      <TodayHero pregnant={pregnant} onFlow={setFlow} onBreath={setBreath} />

      {!safetySeen && <div className="yoga-safety" role="note">
        <ShieldAlert aria-hidden="true" />
        <p><strong>Move within comfort.</strong> Never force a stretch. If something hurts, stop: pain means stop, every time.</p>
        <button type="button" className="icon-button" aria-label="Got it" onClick={() => { setSafetySeen(true); try { window.localStorage.setItem(SAFETY_SEEN_KEY, "1"); } catch { /* shown again next time */ } }}><X aria-hidden="true" /></button>
      </div>}

      <div className="yoga-section-head">
        <h3>Flows</h3>
        <div className="segmented yoga-time" role="radiogroup" aria-label="Flow length">
          {TIME_FILTERS.map((value) => <button key={value} type="button" role="radio" aria-checked={minutes === value} className={minutes === value ? "selected" : ""} onClick={() => setMinutes(value)}>{value ? `${value} min` : "All"}</button>)}
        </div>
      </div>
      {/* Picture cards you swipe sideways (Phase 4, approved sample 4B). The key puts a new filter back at its first card. */}
      <div className="yoga-shelf" key={minutes}>
        {flows.map((item) => (
          <button key={item.id} type="button" className="panel yoga-flow" onClick={() => { setFlow(item); }}>
            <img src={FLOW_ROZI[item.goal]} alt="" width={216} height={168} />
            <span className="yoga-flow-text">
              <small>{GOAL_LABELS[item.goal]}</small>
              <strong>{item.title}</strong>
              <em><Clock aria-hidden="true" /> {flowMinutes(item)} min · {item.steps.length} poses</em>
            </span>
          </button>
        ))}
        {!flows.length && <p className="yoga-empty">No flow that long yet. Try another time.</p>}
      </div>

      <ChallengeCard log={yogaLog} today={currentDate} onStart={(item) => { setFlow(safeFlow(item, pregnant)); }} />

      <div className="yoga-section-head"><h3>Breathe</h3></div>
      <div className="yoga-breaths">
        {BREATH_PATTERNS.map((pattern) => (
          <button key={pattern.id} type="button" className="panel yoga-breath" onClick={() => { setBreath(pattern); }}>
            <span className="yoga-breath-icon"><Wind aria-hidden="true" /></span>
            <strong>{pattern.title}</strong>
          </button>
        ))}
      </div>

      {myFlows.length > 0 && <>
        <div className="yoga-section-head"><h3>My flows</h3></div>
        <div className="yoga-flows">
          {myFlows.map((item) => {
            const steps = decodeFlowSteps(item.steps) ?? [];
            const flowOf: YogaFlow = { id: item.id, title: item.title, goal: "full", level: "beginner", blurb: "", steps };
            return (
              <div key={item.id} className="panel yoga-mine">
                <button type="button" className="yoga-mine-open" onClick={() => { setFlow(safeFlow(flowOf, pregnant)); }}>
                  <span className="yoga-breath-icon"><Sparkles aria-hidden="true" /></span>
                  <span><strong>{item.title}</strong><small>{flowMinutes(flowOf)} min · {new Set(steps.map((step) => step.pose)).size} poses</small></span>
                </button>
                <button type="button" className="icon-button" aria-label={`Delete ${item.title}`} onClick={() => setMyFlows(deleteMyFlow(item.id))}><Trash2 aria-hidden="true" /></button>
              </div>
            );
          })}
        </div>
      </>}

      {/* Pose library (2026-12-01, option A): the workout library's search, then one swipeable row per body position
          with "See all". Searching or "See all" shows a grid, with a way back to the rows. */}
      <div className="yoga-section-head"><h3>Pose library</h3><span className="yoga-count">{poses.length} poses</span></div>
      <GooeySearch value={query} onChange={setQuery} placeholder="Poses or body parts" label="Search poses or body parts" collapsedLabel="Search poses"
        trailing={query ? <button type="button" className="gooey-clear" onClick={() => setQuery("")} aria-label="Clear search"><X aria-hidden="true" /></button> : null} />
      {!query.trim() && group === "all"
        ? <div className="yoga-rows">
          {GROUPS.filter((value): value is YogaGroup => value !== "all").map((value) => {
            const inGroup = poses.filter((item) => item.group === value);
            if (!inGroup.length) return null;
            return (
              <section key={value} className="yoga-row" aria-labelledby={`yoga-row-${value}`}>
                <div className="yoga-row-head">
                  <h4 id={`yoga-row-${value}`}>{GROUP_LABELS[value]} <span>{inGroup.length}</span></h4>
                  <button type="button" className="text-button" onClick={() => setGroup(value)}>See all ›</button>
                </div>
                <div className="yoga-row-scroll">
                  {inGroup.map((item) => (
                    <button key={item.id} type="button" className="yoga-pose yoga-pose-mini" onClick={() => setPose(item)}>
                      <img src={posePicture(item.id, body)} alt="" width={720} height={720} loading="lazy" />
                      <strong>{item.name}</strong>
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
        : <>
          <button type="button" className="text-button yoga-back" onClick={() => { setGroup("all"); setQuery(""); }}>‹ All positions</button>
          {group !== "all" && <h4 className="yoga-grid-title">{GROUP_LABELS[group]}</h4>}
          <div className="yoga-poses">
            {poses.map((item) => (
              <button key={item.id} type="button" className="yoga-pose" onClick={() => setPose(item)}>
                <img src={posePicture(item.id, body)} alt="" width={720} height={720} loading="lazy" />
                <strong>{item.name}</strong>
                <small>{item.targets.join(" · ")}</small>
              </button>
            ))}
            {!poses.length && <p className="yoga-empty">No pose matches that. Try another word.</p>}
          </div>
        </>}

      {canBePregnant && <label className="settings-toggle-row yoga-pregnant">
        <span><strong>I’m pregnant</strong><small>Hides poses that aren’t safe in pregnancy, in flows and the library. Check with your doctor or midwife before starting.</small></span>
        <button type="button" role="switch" aria-checked={pregnant} aria-label="I’m pregnant" className={`toggle ${pregnant ? "on" : ""}`} onClick={() => { setPregnant(!pregnantSetting); savePregnant(!pregnantSetting); }}><span /></button>
      </label>}

      {flow && <YogaPlayer flow={flow} body={body} date={currentDate} onClose={() => setFlow(null)} />}
      {breath && <BreathingPlayer pattern={breath} onClose={() => setBreath(null)} />}
      {pose && <PoseSheet pose={pose} body={body} onClose={() => setPose(null)} />}
      {preview && <FlowPreview flow={safeFlow(preview, pregnant)} body={body} pregnant={pregnant}
        onStart={(item) => { setPreview(null); setFlow(item); }}
        onSave={(item) => { setMyFlows(saveMyFlow(item.title, item.steps)); }}
        onClose={() => setPreview(null)} />}
    </section>
  );
}

/** Today's yoga: the page's one main button. Done for today shows a well-done and a quiet button for one more. */
function TodayHero({ pregnant, onFlow, onBreath }: { pregnant: boolean; onFlow: (flow: YogaFlow) => void; onBreath: (pattern: BreathPattern) => void }) {
  const { ready, done, pick, flow, breath } = useTodaysYoga();
  const today = safeFlow(flow, pregnant);
  const length = `${flowMinutes(today)} min`;
  return (
    <section className={`yoga-hero ${ready ? "" : "is-waiting"}`} aria-labelledby="yoga-hero-title" aria-busy={!ready}>
      <div>
        <small>{done ? "Yoga done today" : "Today’s yoga"}</small>
        <h2 id="yoga-hero-title">{done ? "Lovely work" : breath ? breath.title : today.title}</h2>
        <p>{done ? "Rest, or try one more." : breath ? "About 2 minutes" : `${length} · ${today.steps.length} poses`}</p>
      </div>
      <img src={done || !breath ? "/rozi/yoga-done.webp" : "/rozi/yoga-breathe-in.webp"} alt="" width={138} height={138} />
      {!done && pick && <p className="yoga-hero-why">{pick.reason}</p>}
      <button type="button" className={`button ${done ? "button-subtle" : "button-primary live-next"}`} disabled={!ready} onClick={() => breath ? onBreath(breath) : onFlow(today)}>
        <span>{breath ? "Start breathing" : done ? `${today.title} · ${length}` : `Start · ${length}`}</span><i aria-hidden="true"><ArrowRight /></i>
      </button>
    </section>
  );
}

/**
 * 30-day beginner challenge (Phase 3, 2026-11-30): one flow a day, 5 → 15 minutes, beginner poses only. Each day opens
 * the day after the last one was finished; finishing all 30 earns the "30-day challenge" badge.
 */
function ChallengeCard({ log, today, onStart }: { log: Parameters<typeof challengeProgress>[0]; today: string; onStart: (flow: YogaFlow) => void }) {
  const progress = challengeProgress(log, today);
  const next = progress.next ? challengeFlow(progress.next) : undefined;
  const count = progress.done ? `${progress.done} of ${CHALLENGE_DAYS} done · ` : "";
  return (
    <section className="panel yoga-challenge" aria-labelledby="yoga-challenge-title">
      <img src={progress.finished ? "/rozi/yoga-done.webp" : "/rozi/yoga-challenge.webp"} alt="" width={60} height={60} />
      <div className="yoga-challenge-copy">
        <h3 id="yoga-challenge-title">30-day challenge</h3>
        <p>{!next ? "You did all 30 days! The badge is yours." : progress.unlocked ? `${count || "Next: "}${next.title} · ${flowMinutes(next)} min` : `${count}Day ${progress.next} opens tomorrow`}</p>
        <div className="yoga-challenge-bar" role="progressbar" aria-label="Challenge progress" aria-valuemin={0} aria-valuemax={CHALLENGE_DAYS} aria-valuenow={progress.done}><span style={{ width: `${(progress.done / CHALLENGE_DAYS) * 100}%` }} /></div>
      </div>
      {next && progress.unlocked && <button type="button" className="yoga-challenge-cta" aria-label={`Start day ${progress.next}`} onClick={() => onStart(next)}>Start</button>}
    </section>
  );
}

/** A pose's page, as a sheet: big picture, how to do it, what to feel, breath, easier version and cautions. */
function PoseSheet({ pose, body, onClose }: { pose: YogaPose; body: "f" | "m"; onClose: () => void }) {
  const video = poseVideo(pose);
  const [scrolled, setScrolled] = useState(false);
  const [closing, close] = useClosing(onClose);
  useScrollLock();
  return (
    <div className={`modal-backdrop yoga-sheet-backdrop ${closing ? "is-closing" : ""}`} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
      <section className={`exercise-modal yoga-sheet ${scrolled ? "is-scrolled" : ""}`} role="dialog" aria-modal="true" aria-labelledby="yoga-pose-title" onScroll={(event) => { const next = event.currentTarget.scrollTop > 40; if (next !== scrolled) setScrolled(next); }}>
        <SheetGrip onClose={onClose} />
        <button className="modal-close" aria-label="Close" onClick={() => close()}>×</button>
        <div className="yoga-sheet-picture"><YogaPicture poseId={pose.id} body={body} alt={pose.name} mode="loop" /></div>
        <span className="modal-kicker">{GROUP_LABELS[pose.group]} · {pose.level === "beginner" ? "Beginner" : "Intermediate"}{pose.sides ? " · each side" : ""}</span>
        <h2 id="yoga-pose-title">{pose.name}</h2>
        {pose.sanskrit && <p className="modal-subtitle">{pose.sanskrit}</p>}
        <div className="yoga-targets">{pose.targets.map((target) => <span key={target}>{target}</span>)}</div>
        <h3>How to do it</h3>
        <ol className="yoga-how">{pose.how.map((line) => <li key={line}>{line}</li>)}</ol>
        <p><strong>Feel:</strong> {pose.feel}</p>
        <p><strong>Breathe:</strong> {pose.breath}</p>
        <p><strong>Easier:</strong> {pose.easier}</p>
        {pose.avoid.length > 0 && <div className="yoga-avoid">
          <strong><ShieldAlert aria-hidden="true" /> Take care if you have</strong>
          <ul>{pose.avoid.map((item) => <li key={item}>{CAUTION_LABELS[item]}</li>)}</ul>
          {pose.avoidNote && <p>{pose.avoidNote}</p>}
        </div>}
        {/* The same floating ▶ as the workout guide, in yoga green (2026-12-01): a small round button at the top of the
            sheet that widens to "Watch video" once you scroll into the steps. */}
        <div className="guide-video-fab yoga-video-fab">
          <a className="button" href={video.url} target="_blank" rel="noopener noreferrer" aria-label={`Watch a video of ${pose.name}`}>
            <Play aria-hidden="true" /><span>Watch video</span>
          </a>
        </div>
      </section>
    </div>
  );
}


/**
 * A flow Rozi made, before anything happens: every pose with its side and hold, the total time, and two choices.
 * This is the approval step: nothing starts or saves until the person taps.
 */
function FlowPreview({ flow, body, pregnant, onStart, onSave, onClose }: { flow: YogaFlow; body: "f" | "m"; pregnant: boolean; onStart: (flow: YogaFlow) => void; onSave: (flow: YogaFlow) => void; onClose: () => void }) {
  const [saved, setSaved] = useState(false);
  const [closing, close] = useClosing(onClose);
  useScrollLock();
  return (
    <div className={`modal-backdrop yoga-sheet-backdrop ${closing ? "is-closing" : ""}`} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
      <section className="exercise-modal yoga-sheet" role="dialog" aria-modal="true" aria-labelledby="yoga-preview-title">
        <SheetGrip onClose={onClose} />
        <button className="modal-close" aria-label="Close" onClick={() => close()}>×</button>
        <span className="modal-kicker">Rozi made this for you</span>
        <h2 id="yoga-preview-title">{flow.title}</h2>
        <p className="modal-subtitle">{flowMinutes(flow)} min · {flow.steps.length} steps{pregnant ? " · poses unsafe in pregnancy left out" : ""}</p>
        <ol className="yoga-preview-list">
          {flow.steps.map((step, index) => {
            const pose = yogaPose(step.pose);
            return pose && (
              <li key={index}>
                <img src={posePicture(pose.id, body)} alt="" width={720} height={720} loading="lazy" />
                <span><strong>{pose.name}</strong><small>{step.side ? `${step.side === "left" ? "Left" : "Right"} side · ` : ""}{step.seconds} s</small></span>
              </li>
            );
          })}
        </ol>
        <div className="yoga-preview-actions">
          <button type="button" className="button button-primary" onClick={() => onStart(flow)}><Play aria-hidden="true" /> Start</button>
          <button type="button" className="button button-subtle" disabled={saved} onClick={() => { onSave(flow); setSaved(true); }}><Bookmark aria-hidden="true" /> {saved ? "Saved" : "Save"}</button>
        </div>
        <p className="yoga-preview-note">Saving keeps it in My flows on this phone. Move within comfort; pain means stop.</p>
      </section>
    </div>
  );
}
