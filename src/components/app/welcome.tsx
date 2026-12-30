"use client";

import { useBackClose } from "./use-back-close";
import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  ArrowLeft, ArrowRight, Building2, CalendarCheck, Check, House, PersonStanding, Search, Sparkles, Target, TrendingUp, Warehouse, Zap, type LucideIcon,
} from "lucide-react";
import { MAX_TRAINING_DAYS, MIN_TRAINING_DAYS, shiftDate, trainingDaysHint, trainingDaysValid, WEEKDAY_LABELS } from "@/lib/dates";
import { FIGURE_OPTIONS } from "@/lib/figure";
import { personPicture } from "@/lib/muscle-images";
import { GOAL_OPTIONS, goalOf, goalTitle } from "@/lib/program";
import { LEVEL_OPTIONS, levelOf, levelTitle } from "@/lib/levels";
import { ageFrom, bodyPlan, MIN_AGE, validBodyStats } from "@/lib/body";
import { validBirthDate } from "@/lib/discover";
import { waterTargetMl } from "@/lib/wellness";
import { ACTIVITY_OPTIONS, DID_YOU_KNOW, equipmentPicture, FOCUS_OPTIONS, GYM_OPTIONS, gymPicture, gymPreset, type DailyActivity, type FocusArea, type GymType } from "@/lib/onboarding";
import { BmiCard, draftStats, draftWhy, EMPTY_BODY_DRAFT, WhyFields, whyDraftValid, type BodyDraft } from "./body-form";
import { readSetupDraft, saveSetupDraft } from "@/lib/setup-draft";
import { hasSupabaseConfig } from "@/lib/supabase-browser";
import { EQUIPMENT_OPTIONS } from "@/lib/templates";
import { todayInTimeZone } from "@/lib/demo-data";
import type { EquipmentKey, ExperienceLevel, Profile, TrainingGoal } from "@/lib/types";
import { MusclePicture } from "./muscle-picture";
import { Rozi } from "./rozi";
import { BrandMark } from "./brand-mark";
import { useFitTrack } from "./fit-track-provider";
import { SignInForm } from "./sign-in-form";
import { WriteTitle } from "@/components/ui/write-title";
import { PlanBuilding, preloadPlanRozi } from "./plan-building";
import { WheelPicker } from "@/components/ui/wheel-picker";
import { RulerPicker } from "@/components/ui/ruler-picker";

type Step = "hero" | "slides" | "name" | "style" | "yogadays" | "height" | "weight" | "activity" | "birth" | "stats" | "why" | "fact" | "level" | "goal" | "focus" | "figure"
  | "days" | "length" | "gym" | "equipment" | "firstday" | "reminders" | "building" | "program" | "account";
const BASE_QUESTIONS: Step[] = ["name", "style", "height", "weight", "activity", "birth", "stats", "why", "fact", "level", "goal", "figure", "focus", "days", "yogadays", "length", "gym", "equipment", "firstday", "reminders", "building", "program"];
/** Yoga Phase 2: strength-only questions that yoga-only people skip ("days" become their yoga days). */
const STRENGTH_ONLY = new Set<Step>(["level", "goal", "focus", "length", "gym", "equipment", "building", "program"]);
type TrainingStyle = NonNullable<Profile["trainingStyle"]>;
const STYLE_OPTIONS: Array<{ id: TrainingStyle; title: string; note: string }> = [
  { id: "strength", title: "Strength", note: "Workouts with weights or your body weight, planned for your week" },
  { id: "yoga", title: "Yoga", note: "Calm flows, poses and breathing. No gym questions" },
  { id: "both", title: "Both", note: "Strength workouts, plus yoga on the days you choose" },
];
/** One question with one control: the title sits lower and everything has room (approved screens 2 and 2b). */
const CALM = new Set<Step>(["name", "height", "weight", "birth"]);
/** Steps that can be skipped with the top-right "Skip". */
const SKIPPABLE = new Set<Step>(["activity", "fact", "focus", "figure", "gym", "equipment", "firstday", "reminders"]);
const LENGTHS = [
  { minutes: 30, title: "About 30 minutes", note: "Short and focused" },
  { minutes: 40, title: "About 40 minutes", note: "A steady, unhurried session", recommended: true },
  { minutes: 50, title: "About 50 minutes", note: "More time for each movement" },
];
const GYM_ICONS: Record<GymType, LucideIcon> = { large_gym: Building2, small_gym: Warehouse, home: House, bodyweight: PersonStanding };
/** Flags the app shell acts on after setup: open Train today, and turn on reminders once signed in. */
export const START_TODAY_KEY = "rozfit-start-today";
export const WANT_PUSH_KEY = "rozfit-want-push";

const THIS_YEAR = new Date().getFullYear();
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();
const BIRTH_YEARS = Array.from({ length: 78 }, (_, i) => THIS_YEAR - MIN_AGE - 77 + i);
const HEIGHTS_CM = Array.from({ length: 111 }, (_, i) => 120 + i);
const HEIGHTS_IN = Array.from({ length: 43 }, (_, i) => 48 + i);

/** Everything answered so far, kept on this phone until setup is finished. */
interface SetupDraft {
  step: Step; name: string; style: TrainingStyle | null; yogaDays: number[]; days: number[]; goal: TrainingGoal; goalTouched: boolean; level: ExperienceLevel; body: BodyDraft; focus: FocusArea;
  activity: DailyActivity | null; gym: GymType | null; minutes: number; knowsEquipment: boolean; equipment: EquipmentKey[]; firstDay: "today" | "tomorrow" | "unsure";
  birth: { year: number; month: number; day: number; chosen: boolean };
}

/** First-run setup, one question per screen (like the reference apps). Every answer can be changed later in Settings. */
export function Welcome() {
  const { state, isDemo, completeOnboarding, stageOnboarding, figure, figureChoice, setFigure } = useFitTrack();
  const [draft] = useState(() => readSetupDraft<SetupDraft>());
  // With account sync available, the last step creates the account (or signs in) by email code.
  const [style, setStyle] = useState<TrainingStyle | null>(draft.style ?? state.profile.trainingStyle ?? null);
  const [yogaDays, setYogaDays] = useState<number[]>(draft.yogaDays ?? state.profile.yogaDays ?? []);
  const asked = BASE_QUESTIONS.filter((item) => style === "yoga" ? !STRENGTH_ONLY.has(item) && item !== "yogadays" : style === "both" ? true : item !== "yogadays");
  const QUESTIONS: Step[] = isDemo && hasSupabaseConfig() ? [...asked, "account"] : asked;
  const [step, setStep] = useState<Step>(() => {
    const saved = draft.step === "building" ? "program" : draft.step ?? "hero";
    return saved === "hero" || saved === "slides" || QUESTIONS.includes(saved) ? saved : QUESTIONS[QUESTIONS.length - 1];
  });
  const [slide, setSlide] = useState(0);
  // The question on screen fades out, then the next one fades in (CSS .onb-ask). A second tap while it fades is ignored,
  // and so is a wheel still turning: the answer is the row that showed when Continue was tapped.
  const leaving = useRef(false);
  // After signing out or deleting the account the app opens here with the sign-in form showing (?signin=1).
  const [showSignIn, setShowSignIn] = useState(() => typeof window !== "undefined" && new URLSearchParams(window.location.search).has("signin"));
  const [name, setName] = useState(draft.name ?? (isDemo ? "" : state.profile.displayName));
  const [days, setDays] = useState<number[]>(draft.days ?? state.profile.trainingDays);
  const [goal, setGoal] = useState<TrainingGoal>(draft.goal ?? goalOf(state.profile));
  const [level, setLevel] = useState<ExperienceLevel>(draft.level ?? levelOf(state.profile));
  const [body, setBody] = useState<BodyDraft>({ ...EMPTY_BODY_DRAFT, heightCm: "170", feet: "5", inches: "7", weight: "70", ...draft.body });
  const [goalTouched, setGoalTouched] = useState(draft.goalTouched ?? false);
  const [focus, setFocus] = useState<FocusArea>(draft.focus ?? state.profile.focusArea ?? "balanced");
  const [activity, setActivity] = useState<DailyActivity | null>(draft.activity ?? state.profile.dailyActivity ?? null);
  const [gym, setGym] = useState<GymType | null>(draft.gym ?? state.profile.gymType ?? null);
  const [minutes, setMinutes] = useState(draft.minutes ?? state.profile.preferredSessionMinutes);
  const [knowsEquipment, setKnowsEquipment] = useState(draft.knowsEquipment ?? state.profile.equipmentAvailability === "verified");
  const [equipment, setEquipment] = useState<EquipmentKey[]>(draft.equipment ?? state.profile.availableEquipment);
  const [equipmentQuery, setEquipmentQuery] = useState("");
  const [firstDay, setFirstDay] = useState<"today" | "tomorrow" | "unsure">(draft.firstDay ?? "today");
  // Nothing is saved until a wheel moves: a date nobody chose must never decide whether someone is an adult.
  const [birth, setBirth] = useState(() => {
    if (draft.birth) return draft.birth;
    const [year, month, day] = (validBirthDate(state.profile.birthDate) ?? "1996-06-15").split("-").map(Number);
    return { year, month, day, chosen: Boolean(validBirthDate(state.profile.birthDate)) };
  });
  // The picked day is kept as picked: flicking Month from June to January passes February, and the 30th must come back.
  const birthDay = Math.min(birth.day, daysInMonth(birth.year, birth.month));
  const birthDate = `${birth.year}-${String(birth.month).padStart(2, "0")}-${String(birthDay).padStart(2, "0")}`;
  const birthAge = ageFrom({ birthDate }, todayInTimeZone(state.profile.timeZone)) ?? 0;
  function pickBirth(patch: Partial<typeof birth>) {
    if (!leaving.current) setBirth((current) => ({ ...current, ...patch, chosen: true }));
  }
  function pickHeight(patch: Partial<BodyDraft>) {
    if (!leaving.current) setBody((current) => ({ ...current, ...patch }));
  }
  const bodyStats = { ...draftStats(body, "kg"), age: birthAge || undefined };
  const plan = validBodyStats(bodyStats) ? bodyPlan(bodyStats) : null;
  const position = QUESTIONS.indexOf(step);
  const daysValid = trainingDaysValid(days);
  const daysHint = trainingDaysHint(days.length);
  const metric = body.unit === "metric";
  const canContinue = step === "style" ? Boolean(style) : step === "yogadays" ? yogaDays.length > 0 : step === "name" ? Boolean(name.trim()) : step === "stats" ? Boolean(plan) : step === "why" ? whyDraftValid(body) : step === "days" ? daysValid : step === "activity" ? Boolean(activity) : step === "figure" ? Boolean(figureChoice) : step === "gym" ? Boolean(gym) : step === "birth" ? birth.chosen && birthAge >= MIN_AGE : true;

  // A refresh or a closed app comes back to this question with the answers filled in. The app shell removes it after setup.
  useEffect(() => {
    if (step === "hero") return;
    saveSetupDraft({ step, name, style, yogaDays, days, goal, goalTouched, level, body, focus, activity, gym, minutes, knowsEquipment, equipment, firstDay, birth } satisfies SetupDraft);
  }, [step, name, style, yogaDays, days, goal, goalTouched, level, body, focus, activity, gym, minutes, knowsEquipment, equipment, firstDay, birth]);

  useEffect(() => { if (step === "firstday" || step === "reminders") preloadPlanRozi(); }, [step]);

  function answers(): Partial<Profile> {
    const today = todayInTimeZone(state.profile.timeZone);
    return {
      displayName: name.trim() || state.profile.displayName,
      goal,
      experience: level,
      heightCm: bodyStats.heightCm,
      ...(birth.chosen ? { birthDate, birthYear: birth.year } : {}),
      why: draftWhy(body),
      focusArea: focus,
      ...(activity ? { dailyActivity: activity } : {}),
      ...(gym ? { gymType: gym } : {}),
      // The level starts with training (day one is set when setup finishes).
      levelSince: undefined,
      trainingDays: days,
      sessionsPerWeek: days.length,
      trainingStyle: style ?? "strength",
      // Yoga only: the chosen days are the yoga days. Both: the extra step. Strength: none.
      yogaDays: style === "yoga" ? days : style === "both" ? yogaDays : [],
      preferredSessionMinutes: minutes,
      equipmentAvailability: knowsEquipment ? "verified" : "unknown",
      availableEquipment: knowsEquipment ? equipment : [],
      // "Tomorrow" starts the plan tomorrow, so today is never counted as missed.
      ...(firstDay === "tomorrow" ? { trainingStartDate: shiftDate(today, 1) } : {}),
    };
  }

  function rememberFirstDay() {
    try {
      if (firstDay === "today") window.localStorage.setItem(START_TODAY_KEY, "1");
      else window.localStorage.removeItem(START_TODAY_KEY);
    } catch { /* private mode: Home still has the workout */ }
  }

  function finish() {
    rememberFirstDay();
    completeOnboarding(answers(), bodyStats.weightKg);
  }

  /** The unit is for height only: weight is always asked in kg (owner, 2026-12-16; feet-and-inches people in India
   *  weigh in kg). */
  function switchUnit(unit: "metric" | "us") {
    setBody((current) => current.unit === unit ? current : { ...current, unit });
  }
  function go(next: Step) {
    const show = () => { leaving.current = false; setStep(next); window.scrollTo({ top: 0 }); };
    const parts = document.querySelectorAll(".onb-ask > :not(.onb-top, .onb-cta)");
    if (leaving.current) return;
    if (!parts.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { show(); return; }
    leaving.current = true;
    parts.forEach((part) => part.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" }));
    window.setTimeout(show, 160);
  }

  /** The arrow at the top and the phone's Back button do the same. */
  function back() {
    if (step === "slides" && slide) { setSlide(slide - 1); return; }
    const before = step === "slides" ? "hero" : position <= 0 ? "slides" : QUESTIONS[position - 1];
    go(before === "building" ? "reminders" : before);
  }
  useBackClose(back, step !== "hero");

  function next() {
    // The email step finishes by signing in, never by this button or a bubbled form submit.
    if (!canContinue || step === "account") return;
    if (step === "stats") {
      // The BMI result picks the suggested goal (until the person picks one themselves).
      if (plan && !goalTouched) { setGoal(plan.recommendedGoal); setDays(GOAL_OPTIONS.find((option) => option.id === plan.recommendedGoal)?.days ?? days); }
    }
    if (position === QUESTIONS.length - 1) finish();
    else go(QUESTIONS[position + 1]);
  }

  function skip() {
    if (step === "gym" && !gym) { setGym("bodyweight"); setKnowsEquipment(false); setEquipment([]); }
    go(QUESTIONS[position + 1]);
  }

  async function allowReminders() {
    try {
      if ("Notification" in window && Notification.permission === "default") await Notification.requestPermission();
      window.localStorage.setItem(WANT_PUSH_KEY, "1");
    } catch { /* not supported here; reminders can be turned on in Settings */ }
    next();
  }

  const shownEquipment = useMemo(() => {
    const words = equipmentQuery.trim().toLowerCase();
    return EQUIPMENT_OPTIONS.filter((item) => !words || item.label.toLowerCase().includes(words));
  }, [equipmentQuery]);

  const Frame = step === "account" ? "section" : "form";

  if (step === "hero") {
    return (
      <main className="onb">
        <section className="onb-frame onb-hero" aria-labelledby="onb-title">
          <div className="onb-brand"><BrandMark /><strong>RozFit</strong></div>
          <div className="onb-hero-art">
            <div className="onb-rozi">
              <span className="onb-rozi-hello" aria-hidden="true">Hi, I’m Rozi!</span>
              <Rozi mood="hello" size={240} priority className="onb-rozi-img" />
            </div>
          </div>
          <h1 id="onb-title">Small steps.<br />Every day.</h1>
          <p className="onb-lead">I’m your workout buddy. A simple strength plan that fits your week, shows you each movement, and adjusts to how you feel.</p>
          <button className="button button-primary onb-cta live-next" onClick={() => go("slides")}><span>Get started</span><i><ArrowRight aria-hidden="true" /></i></button>
          {isDemo && hasSupabaseConfig() && (showSignIn
            ? <div className="onb-sign-in"><SignInForm /></div>
            : <button type="button" className="text-button onb-link" onClick={() => setShowSignIn(true)}>I already have an account</button>)}
        </section>
      </main>
    );
  }

  if (step === "slides") {
    const slides = [
      { title: "Log every set", text: "Tick sets as you go. Rozi times your rest and remembers your weights." },
      { title: "See your progress", text: "Charts, records and a streak calendar show what’s working." },
      { title: "Train with friends", text: "Add friends and trainers, send nudges and take on challenges." },
    ];
    const current = slides[slide];
    return (
      <main className="onb">
        <section className="onb-frame slides" aria-labelledby="onb-title">
          <div className="onb-top"><button type="button" className="onb-back" aria-label="Back" onClick={back}><ArrowLeft aria-hidden="true" /></button><button type="button" className="onb-skip" onClick={() => go("name")}>Skip</button></div>
          <h1 id="onb-title">{current.title}</h1>
          <p className="onb-lead">{current.text}</p>
          <span className="slide-art" aria-hidden="true"><Image key={slide} src={`/rozi/slides/v1/${["slide-log", "slide-progress", "slide-friends"][slide]}.webp`} alt="" width={900} height={600} sizes="(max-width: 700px) 90vw, 440px" priority /></span>
          <div className="fact-dots" aria-hidden="true">{slides.map((_, i) => <span key={i} className={i === slide ? "on" : ""} />)}</div>
          <button className="button button-primary onb-cta live-next" onClick={() => slide < slides.length - 1 ? setSlide(slide + 1) : go("name")}><span>Continue</span><i><ArrowRight aria-hidden="true" /></i></button>
        </section>
      </main>
    );
  }

  if (step === "building") {
    const short = days.map((day) => WEEKDAY_LABELS[day]).join(", ");
    const place = GYM_OPTIONS.find((option) => option.id === gym)?.label ?? "No gym chosen";
    return <PlanBuilding onDone={() => setStep("program")} answers={[
      `${days.length} days: ${short}`,
      `${goalTitle(goal)}, ${levelTitle(level).toLowerCase()} level`,
      knowsEquipment && equipment.length ? `${place}, ${equipment.length} ${equipment.length === 1 ? "piece" : "pieces"} of equipment` : `${place}, bodyweight moves`,
      `About ${minutes} minutes${focus !== "balanced" ? `, extra ${FOCUS_OPTIONS.find((option) => option.id === focus)?.label.toLowerCase()}` : ""}`,
    ]} />;
  }

  const optionalStep = SKIPPABLE.has(step);
  return (
    <main className="onb">
      {/* The email step has its own form, and forms cannot sit inside each other. */}
      <Frame className={`onb-frame onb-ask ${CALM.has(step) ? "onb-calm" : ""}`} aria-labelledby="onb-title" onSubmit={step === "account" ? undefined : (event: React.FormEvent) => { event.preventDefault(); next(); }}>
        <div className="onb-top">
          <button type="button" className="onb-back" aria-label="Back" onClick={back}><ArrowLeft aria-hidden="true" /></button>
          <div className="onb-progress" role="progressbar" aria-label="Setup progress" aria-valuemin={1} aria-valuemax={QUESTIONS.length} aria-valuenow={position + 1}>
            {[0, 1, 2].map((part) => <i key={part}><b style={{ width: `${Math.min(1, Math.max(0, ((position + 1) / QUESTIONS.length) * 3 - part)) * 100}%` }} /></i>)}
          </div>
          {optionalStep && <button type="button" className="onb-skip" onClick={skip}>Skip</button>}
        </div>

        {step === "name" && <>
          <WriteTitle>What should we call you?</WriteTitle>
          <p className="onb-lead">Your first name is enough.</p>
          <input className="onb-input" type="text" autoComplete="given-name" autoFocus maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="Your first name" aria-label="Your first name" />
        </>}

        {step === "height" && <>
          <WriteTitle>What’s your height?</WriteTitle>
          <p className="onb-lead">Only used for your plan. It stays private.</p>
          <div className="segmented onb-unit-toggle" role="radiogroup" aria-label="Height unit">
            <button type="button" role="radio" aria-checked={metric} className={metric ? "selected" : ""} onClick={() => switchUnit("metric")}>Centimetres</button>
            <button type="button" role="radio" aria-checked={!metric} className={!metric ? "selected" : ""} onClick={() => switchUnit("us")}>Feet and inches</button>
          </div>
          {metric
            ? <WheelPicker key="cm" label="Height in centimetres" items={HEIGHTS_CM} value={Number(body.heightCm) || 170} format={(cm) => `${cm} cm`} onChange={(cm) => pickHeight({ heightCm: String(cm) })} />
            : <WheelPicker key="in" label="Height in feet and inches" items={HEIGHTS_IN} value={(Number(body.feet) || 5) * 12 + (Number(body.inches) || 0)} format={(inches) => `${Math.floor(inches / 12)}′ ${inches % 12}″`} onChange={(inches) => pickHeight({ feet: String(Math.floor(inches / 12)), inches: String(inches % 12) })} />}
        </>}

        {step === "weight" && <>
          <WriteTitle>What’s your weight?</WriteTitle>
          <p className="onb-lead">Only used for your plan. It stays private.</p>
          <RulerPicker key="kg" label="Weight in kilograms" min={30} max={200} step={0.5} major={5} unit="kg" value={Number(body.weight) || 70} onChange={(kg) => setBody((current) => ({ ...current, weight: String(kg) }))} />
          <div className="panel weight-water"><span aria-hidden="true">💧</span><div><strong>{(waterTargetMl(bodyStats.weightKg ?? null, false) / 1000).toFixed(1)} L</strong><small>Example water target a day</small></div></div>
        </>}

        {step === "activity" && <>
          <WriteTitle>How active is your typical day?</WriteTitle>
          <p className="onb-lead">Outside your workouts. It tunes your water target and stretch suggestions.</p>
          <div className="onb-options" role="radiogroup" aria-label="Typical day">{ACTIVITY_OPTIONS.map((option) => <button key={option.id} type="button" role="radio" aria-checked={activity === option.id} className={`onb-option ${activity === option.id ? "selected" : ""}`} onClick={() => setActivity(option.id)}><span><strong>{option.label}</strong><small>{option.note}</small></span><span className="onb-check">{activity === option.id && <Check aria-hidden="true" />}</span></button>)}</div>
        </>}

        {step === "birth" && <>
          <WriteTitle>When were you born?</WriteTitle>
          <p className="onb-lead">Your age sets safe targets. It stays private.</p>
          <div className="wheels wheels-date">
            <WheelPicker label="Day" items={Array.from({ length: daysInMonth(birth.year, birth.month) }, (_, i) => i + 1)} value={birthDay} onChange={(day) => pickBirth({ day })} />
            <WheelPicker label="Month" items={MONTHS} value={birth.month} format={(month) => MONTH_NAMES[month - 1]} onChange={(month) => pickBirth({ month })} />
            <WheelPicker label="Year" items={BIRTH_YEARS} value={birth.year} onChange={(year) => pickBirth({ year })} />
          </div>
          <div className="birth-age" role="status">{!birth.chosen ? <p>Scroll the wheels to your date of birth.</p>
            : birthAge < MIN_AGE ? <p className="body-warn">RozFit is for ages {MIN_AGE} and up.</p>
              : <div className="ruler-value"><strong>{birthAge}</strong><span>years old</span></div>}</div>
        </>}

        {step === "stats" && <>
          <WriteTitle>Done! Check your details</WriteTitle>
          <div className="stats-grid">
            <div><strong>{bodyStats.age ?? "—"}</strong><small>Age</small></div>
            <div><strong>{metric ? `${body.heightCm} cm` : `${body.feet}′ ${body.inches}″`}</strong><small>Height</small></div>
            <div><strong>{body.weight} kg</strong><small>Weight</small></div>
          </div>
          {plan ? <>
            <div className="bmi-toast" role="status"><Zap aria-hidden="true" /><span>Your BMI is <strong>{plan.bmi}</strong>. {plan.band === "healthy" ? "Nice! Let’s get you even stronger." : "Rozi has a plan for that."}</span></div>
            <BmiCard plan={plan} />
          </> : <p className="body-warn">These numbers don’t look right. Go back and check them.</p>}
        </>}

        {step === "why" && <>
          <WriteTitle>Why are you starting?</WriteTitle>
          <p className="onb-lead">Pick up to 3. On tough days, Rozi will remind you why you began.</p>
          <WhyFields draft={body} onChange={setBody} />
        </>}

        {step === "fact" && <>
          <article className="panel fact-card">
            <Rozi mood="hello" size={120} />
            <span className="onb-kicker"><Sparkles aria-hidden="true" /> Did you know?</span>
            <h2 id="onb-title">{DID_YOU_KNOW[0].title}</h2>
            <p>{DID_YOU_KNOW[0].text}</p>
            <p><strong>You’re in the right place{name.trim() ? `, ${name.trim()}` : ""}.</strong></p>
          </article>
        </>}

        {step === "level" && <>
          <WriteTitle>How much have you trained?</WriteTitle>
          <p className="onb-lead">Your first workouts start at this level. As you keep showing up, RozFit moves you up by itself.</p>
          {plan && (plan.band === "obese" || plan.youth) && <p className="onb-hint">Rozi suggests <strong>Beginner</strong> to start — it’s kindest on your joints, and you’ll move up as you go.</p>}
          <div className="onb-options" role="radiogroup" aria-label="Fitness level">{LEVEL_OPTIONS.map((option) => <button key={option.id} type="button" role="radio" aria-checked={level === option.id} className={`onb-option ${level === option.id ? "selected" : ""}`} onClick={() => setLevel(option.id)}><span><strong>{option.title}</strong><small>{option.note}</small></span><span className="onb-check">{level === option.id && <Check aria-hidden="true" />}</span></button>)}</div>
        </>}

        {step === "goal" && <>
          <WriteTitle>What’s your main goal?</WriteTitle>
          <p className="onb-lead">Your plan, weekly split and progress steps follow this. You can change it later in Settings.</p>
          <div className="onb-options" role="radiogroup" aria-label="Goal">{GOAL_OPTIONS.map((option) => <button key={option.id} type="button" role="radio" aria-checked={goal === option.id} className={`onb-option ${goal === option.id ? "selected" : ""}`} onClick={() => { setGoal(option.id); setDays(option.days); setGoalTouched(true); }}><span><strong>{option.title}{plan?.recommendedGoal === option.id && <em className="onb-recommended">Suggested for you</em>}</strong><small>{option.note}</small></span><span className="onb-check">{goal === option.id && <Check aria-hidden="true" />}</span></button>)}</div>
        </>}

        {step === "focus" && <>
          <WriteTitle>Any muscle to focus on?</WriteTitle>
          <p className="onb-lead">Your plan stays well-rounded; a focus muscle gets one extra set when it’s trained.</p>
          <div className="onb-options" role="radiogroup" aria-label="Focus muscle">{FOCUS_OPTIONS.map((option) => <button key={option.id} type="button" role="radio" aria-checked={focus === option.id} className={`onb-option with-thumb ${focus === option.id ? "selected" : ""}`} onClick={() => setFocus(option.id)}>
            <span className="onb-thumb"><MusclePicture figure={figure} region={option.regions[0]} highlight={option.regions} /></span>
            <span><strong>{option.label}{option.id === "balanced" && <em className="onb-recommended">Recommended</em>}</strong><small>{option.note}</small></span>
            <span className="onb-check">{focus === option.id && <Check aria-hidden="true" />}</span>
          </button>)}</div>
        </>}

        {step === "figure" && <>
          <WriteTitle>Which figure should we show?</WriteTitle>
          <p className="onb-lead">Used for the exercise pictures and muscle maps. It does not change your plan.</p>
          <div className="onb-figures" role="radiogroup" aria-label="Figure">
            {FIGURE_OPTIONS.map((option) => <button key={option.id} type="button" role="radio" aria-checked={figureChoice === option.id} className={`onb-figure ${figureChoice === option.id ? "selected" : ""}`} onClick={() => setFigure(option.id)}>
              <Image src={personPicture(option.id)} width={400} height={802} alt="" priority sizes="(max-width: 700px) 40vw, 200px" />
              <span>{option.label}</span>
            </button>)}
          </div>
        </>}

        {step === "style" && <>
          <WriteTitle>What brings you here{name.trim() ? `, ${name.trim()}` : ""}?</WriteTitle>
          <p className="onb-lead">You can change this any time in Settings.</p>
          <div className="onb-options" role="radiogroup" aria-label="What brings you here">{STYLE_OPTIONS.map((option) => <button key={option.id} type="button" role="radio" aria-checked={style === option.id} className={`onb-option ${style === option.id ? "selected" : ""}`} onClick={() => setStyle(option.id)}><span><strong>{option.title}</strong><small>{option.note}</small></span><span className="onb-check">{style === option.id && <Check aria-hidden="true" />}</span></button>)}</div>
        </>}

        {step === "yogadays" && <>
          <WriteTitle>Which days for yoga?</WriteTitle>
          <p className="onb-lead">A short flow on these days. Rest days from weights are a great fit.</p>
          <div className="onb-days">{WEEKDAY_LABELS.map((label, day) => <button key={label} type="button" className={yogaDays.includes(day) ? "selected" : ""} aria-pressed={yogaDays.includes(day)} onClick={() => setYogaDays((current) => current.includes(day) ? current.filter((value) => value !== day) : [...current, day].sort((a, b) => a - b))}>{label}</button>)}</div>
          <p className="onb-hint" role="status">{yogaDays.length} {yogaDays.length === 1 ? "day" : "days"} chosen</p>
        </>}

        {step === "days" && <>
          <WriteTitle>{style === "yoga" ? "Which days for yoga" : "Which days suit you"}{name.trim() ? `, ${name.trim()}` : ""}?</WriteTitle>
          <p className="onb-lead">{style === "yoga" ? `Pick ${MIN_TRAINING_DAYS} to ${MAX_TRAINING_DAYS} days for a flow. Short and often works best.` : `Pick ${MIN_TRAINING_DAYS} to ${MAX_TRAINING_DAYS} days. Rest days help your muscles recover.`}</p>
          <div className="onb-days">{WEEKDAY_LABELS.map((label, day) => <button key={label} type="button" className={days.includes(day) ? "selected" : ""} aria-pressed={days.includes(day)} onClick={() => setDays((current) => current.includes(day) ? current.filter((value) => value !== day) : [...current, day].sort((a, b) => a - b))}>{label}</button>)}</div>
          <p className={`onb-hint ${daysValid ? "" : "warn"}`} role="status">{days.length} {days.length === 1 ? "day" : "days"} chosen{daysHint ? ` · ${daysHint}` : ""}</p>
        </>}

        {step === "length" && <>
          <WriteTitle>How long should a session be?</WriteTitle>
          <p className="onb-lead">Pick what you can keep up most weeks.</p>
          <div className="onb-options" role="radiogroup" aria-label="Session length">{LENGTHS.map((option) => <button key={option.minutes} type="button" role="radio" aria-checked={minutes === option.minutes} className={`onb-option ${minutes === option.minutes ? "selected" : ""}`} onClick={() => setMinutes(option.minutes)}><span><strong>{option.title}{option.recommended && <em className="onb-recommended">Recommended</em>}</strong><small>{option.note}</small></span><span className="onb-check">{minutes === option.minutes && <Check aria-hidden="true" />}</span></button>)}</div>
        </>}

        {step === "gym" && <>
          <WriteTitle>Where do you work out?</WriteTitle>
          <p className="onb-lead">This sets your starting equipment. You can fine-tune it next.</p>
          <div className="gym-cards" role="radiogroup" aria-label="Where you train">{GYM_OPTIONS.map((option) => (
            <button key={option.id} type="button" role="radio" aria-checked={gym === option.id} className={`gym-card ${gym === option.id ? "selected" : ""}`} onClick={() => { setGym(option.id); setEquipment(gymPreset(option.id)); setKnowsEquipment(option.id !== "bodyweight"); }}>
              <span className="gym-card-photo"><Image src={gymPicture(option.id)} alt="" width={960} height={600} sizes="(max-width: 700px) 46vw, 260px" loading="eager" /></span>
              <span className="gym-card-text"><strong>{option.label}</strong><small>{option.note}</small></span>
              <span className="onb-check">{gym === option.id && <Check aria-hidden="true" />}</span>
            </button>
          ))}</div>
        </>}

        {step === "equipment" && <>
          <WriteTitle>Check your equipment</WriteTitle>
          <p className="onb-lead">Your plan only uses what’s switched on. You can change it any time in Settings.</p>
          <label className="settings-search equip-search"><Search aria-hidden="true" /><input type="search" value={equipmentQuery} onChange={(event) => setEquipmentQuery(event.target.value)} placeholder="Search equipment" aria-label="Search equipment" /></label>
          <div className="equip-list">{shownEquipment.map((item) => {
            const on = knowsEquipment && equipment.includes(item.id);
            return <button key={item.id} type="button" role="switch" aria-checked={on} className="equip-row" onClick={() => {
              setKnowsEquipment(true);
              setEquipment((current) => current.includes(item.id) ? current.filter((value) => value !== item.id) : [...current, item.id]);
            }}><span className="equip-pic"><Image src={equipmentPicture(item.id)} unoptimized={equipmentPicture(item.id).endsWith(".svg")} alt="" width={96} height={96} sizes="56px" loading="eager" /></span><span>{item.label}</span><span className={`switch ${on ? "on" : ""}`} aria-hidden="true" /></button>;
          })}</div>
          <p className="onb-hint">{knowsEquipment && equipment.length ? `${equipment.length} switched on` : "Nothing on: every workout uses bodyweight moves."}</p>
        </>}

        {step === "firstday" && <>
          <WriteTitle>Great! When’s your first workout?</WriteTitle>
          <p className="onb-lead">People who start within a few days are much more likely to keep going. No pressure, though.</p>
          <div className="onb-options" role="radiogroup" aria-label="First workout">{([["today", "Today", "Let’s go — Train opens right away"], ["tomorrow", "Tomorrow", "Your plan starts tomorrow"], ["unsure", "Not sure yet", "Start whenever you’re ready"]] as const).map(([id, title, note]) => <button key={id} type="button" role="radio" aria-checked={firstDay === id} className={`onb-option ${firstDay === id ? "selected" : ""}`} onClick={() => setFirstDay(id)}><span><strong>{title}</strong><small>{note}</small></span><span className="onb-check">{firstDay === id && <Check aria-hidden="true" />}</span></button>)}</div>
          {firstDay === "today" && <p className="bmi-toast"><Zap aria-hidden="true" /><span>You mean business, and Rozi loves it!</span></p>}
        </>}

        {step === "reminders" && <>
          <WriteTitle>Never miss a workout</WriteTitle>
          <p className="onb-lead">Rozi sends a short reminder on training days, a water nudge and a gentle comeback note. You choose which ones in Settings.</p>
          <div className="push-preview" aria-hidden="true">
            <div className="push-preview-head"><img src="/icons/icon-192.png" alt="" /> ROZFIT <time>now</time></div>
            <strong>Good morning{name.trim() ? `, ${name.trim()}` : ""}! 💪</strong>
            <p>Today’s workout is ready: about {minutes} minutes. Rozi’s waiting.</p>
          </div>
          <button type="button" className="button button-primary onb-cta live-next" onClick={() => void allowReminders()}><span>Allow notifications</span><i><ArrowRight aria-hidden="true" /></i></button>
        </>}

        {step === "program" && <>
          <span className="program-art"><Image src="/gyms/v1/program.webp" alt="" width={960} height={640} sizes="(max-width: 700px) 92vw, 460px" priority /></span>
          <span className="onb-kicker">Recommended program</span>
          <WriteTitle>Your personalised program</WriteTitle>
          <p className="onb-lead">{goalTitle(goal)}, built for {days.length} days a week at the {levelTitle(level).toLowerCase()} level.</p>
          <div className="program-grid">
            <div className="program-tile"><small>Goal</small><strong>{goalTitle(goal)}</strong><Target aria-hidden="true" /></div>
            <div className="program-tile"><small>Equipment</small><strong>{GYM_OPTIONS.find((option) => option.id === gym)?.label ?? (knowsEquipment ? `${equipment.length} items` : "Bodyweight")}</strong>{(() => { const Icon = gym ? GYM_ICONS[gym] : PersonStanding; return <Icon aria-hidden="true" />; })()}</div>
            <div className="program-tile"><small>Level</small><strong>{levelTitle(level)}</strong><div className="program-bars">{LEVEL_OPTIONS.map((option, i) => <span key={option.id} className={i <= LEVEL_OPTIONS.findIndex((item) => item.id === level) ? "on" : ""} />)}</div></div>
            <div className="program-tile"><small>Workouts / week</small><strong>{days.length}</strong><div className="program-bars">{WEEKDAY_LABELS.map((label, i) => <span key={label} className={i < days.length ? "on" : ""} />)}</div></div>
            <div className="program-tile"><small>Focus</small><strong>{FOCUS_OPTIONS.find((option) => option.id === focus)?.label}</strong></div>
            <div className="program-tile"><small>Session</small><strong>About {minutes} min</strong></div>
          </div>
          <h3 className="train-subhead">Training strategy</h3>
          <div className="panel program-strategy">
            <div><TrendingUp aria-hidden="true" /><span><strong>Progressive overload</strong><small>Reps go up first, then a small weight step, so you keep getting stronger safely.</small></span></div>
            <div><CalendarCheck aria-hidden="true" /><span><strong>Rest built in</strong><small>Rest days and recovery weeks are planned; missed days never pile up.</small></span></div>
            <div><Sparkles aria-hidden="true" /><span><strong>Progress you can see</strong><small>Charts, records, streaks and a weekly note from Rozi.</small></span></div>
          </div>
        </>}

        {step === "account" && <>
          <Rozi mood="signin" size={120} className="onb-account-rozi" />
          <WriteTitle>Save your plan{name.trim() ? `, ${name.trim()}` : ""}</WriteTitle>
          <p className="onb-lead">Enter your email and we’ll send a 6-digit code. No password. Your plan, streak and progress stay safe on any phone, and you can add friends.</p>
          <div className="onb-sign-in"><SignInForm beforeSignIn={() => { rememberFirstDay(); stageOnboarding(answers(), bodyStats.weightKg); }} /></div>
          <button type="button" className="text-button onb-link" onClick={finish}>Do this later</button>
        </>}

        {step !== "account" && step !== "reminders" && <button className="button button-primary onb-cta live-next" disabled={!canContinue}><span>{step === "program" ? (QUESTIONS.includes("account") ? "Save my program" : "Start my plan") : position === QUESTIONS.length - 1 ? "Start my plan" : "Continue"}</span><i><ArrowRight aria-hidden="true" /></i></button>}
        {step === "reminders" && <button type="button" className="text-button onb-link" onClick={next}>Not now</button>}
      </Frame>
    </main>
  );
}
