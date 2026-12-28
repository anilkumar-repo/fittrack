"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUp, CalendarDays, Check, ChevronRight, Dumbbell, Flag, Menu, PersonStanding, Smartphone, Sparkles, TrendingUp } from "lucide-react";
import { sessionForDate, useFitTrack } from "@/components/app/fit-track-provider";
import { useKeyboardFit } from "@/components/app/use-keyboard-fit";
import { DEFAULT_CHECK_IN, useWorkoutDay } from "@/components/app/use-workout-day";
import { dateLabel, hourIn, nextTrainingDate, weekDates } from "@/lib/dates";
import { deadliftInfo, deadliftNextLine } from "@/lib/deadlifts";
import { formatWeight } from "@/lib/logging";
import { calculatePersonalRecords } from "@/lib/progress";
import { calculateStreak } from "@/lib/rozi";
import { doneDates } from "@/lib/training-days";
import { suggestionForDay } from "@/lib/mobility";
import { BMI_BAND_LABEL, bmi, bmiBand } from "@/lib/body";
import { muscleRecovery, readyCount, recoveryLine, weeklyReport } from "@/lib/recovery";
import { careOf } from "@/lib/care";
import { keptOnPhone, offersTraining } from "@/lib/rozi-care";
import { askedInIndian, INDIAN_PAIN, languageAnswer, tipFor } from "@/lib/rozi-tips";
import { detectIntent, MAX_MESSAGE_LENGTH, SUGGESTED_QUESTIONS, type RoziIntent } from "@/lib/rozi-chat";
import { planWorkout, type RoziPlan } from "@/lib/rozi-plan";
import { routinePlan } from "@/lib/pro-tracking";
import { loadRoutines, saveRoutine } from "@/lib/routines-store";
import { phoneChecked, type CheckEvent } from "@/lib/rozi-ai/checked";
import type { WorkoutSession } from "@/lib/types";
import { isAdultOn } from "@/lib/discover";
import { swapCard, type RoziCard } from "@/lib/rozi-ai/cards";
import { exerciseAsked, exerciseCard } from "@/lib/rozi-ai/exercise-lookup";
import { swapSuggestion, SWAP_BLOCK_TEXT } from "@/lib/exercise-swap";
import { askRoziAi, readRoziAiChoice, ROZI_AI_CHOICE_EVENT, saveRoziAiChoice, type RoziAiChoice } from "@/lib/rozi-ai/client";
import { LivingRozi } from "@/components/app/rozi";
import { RoziCards } from "@/components/app/rozi-cards";
import { RoziHistorySheet } from "@/components/app/rozi-history-sheet";
import { RoziActionsContext, type RoziMoodState } from "@/components/app/rozi-action-card";
import { RoziPlanCard, type PlanOutcome } from "@/components/app/rozi-plan-card";
import { RoziReportSheet } from "@/components/app/rozi-report-sheet";
import { RoziActionsSheet } from "@/components/app/rozi-actions-sheet";
import { useRoziAction } from "@/components/app/use-rozi-action";
import type { RoziAction } from "@/lib/rozi-ai/actions/action-types";
import { loadConversation, saveReply, type RoziStoredMessage } from "@/lib/rozi-ai/history";

interface Message {
  from: "me" | "rozi"; title?: string; text: string; link?: { href: string; label: string }; plan?: RoziPlan;
  /** What was really read for this answer. */
  checked?: string[];
  /** Restored from history. */
  reopened?: boolean;
  /** Cards from Rozi AI (built on the server from real data). */
  cards?: RoziCard[];
  /** "ai" = answered by Rozi AI · "phone" = Rozi AI was on but busy, so answered on this phone · "care" = kept on this phone (rozi-care.ts). */
  source?: "ai" | "phone" | "care";
}

/** The four questions with a row of their own on the first screen; the rest stay as chips. */
const STARTERS = [
  { question: SUGGESTED_QUESTIONS[0], Icon: Dumbbell, tint: "" },
  { question: SUGGESTED_QUESTIONS[4], Icon: TrendingUp, tint: "teal" },
  { question: SUGGESTED_QUESTIONS[5], Icon: PersonStanding, tint: "gold" },
  { question: SUGGESTED_QUESTIONS[6], Icon: CalendarDays, tint: "blue" },
];

/** One face and one line for what Rozi is doing (approved preview 7). */
const MOODS: Record<RoziMoodState, { face: string; line: string }> = {
  ready: { face: "happy", line: "Ready to help" },
  thinking: { face: "focused", line: "Thinking" },
  suggesting: { face: "wink", line: "Has a suggestion" },
  saving: { face: "focused", line: "Saving and checking" },
  done: { face: "party", line: "Done" },
  caring: { face: "cozy", line: "Taking care of you" },
  problem: { face: "shy", line: "That didn’t save" },
};
const newLocalId = () => `local-${Date.now()}`;
/** "Why are deadlifts locked?", "when can I deadlift?": answered from the log, not with the exercise. */
const DEADLIFT_ACCESS = /^(?=.*\b(deadlifts?|rdls?)\b)(?=.*\b(unlock\w*|lock\w*|when|why|can i|can’t|can't|allowed|ready|left|open)\b)/i;
const PAIN = /\b(pain\w*|hurt\w*|injur\w*|ach(e|es|ing)|dizzy)\b/i;

/** The conversation that is open, for this visit only. */
const OPEN_CHAT_KEY = "rozfit-rozi-open-chat";

function openChatId(): string | null {
  try { return window.sessionStorage.getItem(OPEN_CHAT_KEY); } catch { return null; /* storage blocked */ }
}

/** A saved message as the chat shows it. */
function storedMessage(item: RoziStoredMessage): Message {
  if (item.sender === "me") return { from: "me", text: item.message };
  const plan = item.cards?.find((card) => card.type === "plan");
  return { from: "rozi", text: item.message, reopened: true, ...(item.cards?.length ? { cards: item.cards } : {}), ...(item.source ? { source: item.source } : {}), ...(plan?.type === "plan" ? { plan: plan.plan } : {}) };
}

/**
 * Ask Rozi: questions answered from the person's own saved workouts. With Rozi AI switched on (signed-in adults), the
 * question goes to /api/rozi/chat, which answers from the same data with an AI model and returns cards; otherwise —
 * and whenever the AI can't answer — Rozi answers on this phone. Nothing is made up: with no data, Rozi says so.
 */
export function RoziChatScreen() {
  const { state, getState, recordedSessions, currentDate, planningProfile, upsertSession, isDemo, browserClient, setNotice, yogaDays, weightUnit } = useFitTrack();
  const router = useRouter();
  const { plan, session: today } = useWorkoutDay(currentDate, DEFAULT_CHECK_IN);
  const name = state.profile.displayName;
  const greeting: Message = { from: "rozi", title: `Hi ${name}, I’m Rozi.`, text: "I answer from what you’ve logged. I’ll show you what I checked, and I never change anything without your OK." };
  const [messages, setMessages] = useState<Message[]>([greeting]);
  // Rozi AI chat history (stage 6): the conversation this chat is saved to, and the history sheet.
  const [conversationId, setConversationId] = useState<string | null>(null);
  const asked = useRef(false);
  // Coming back to an open chat: its messages are on their way, so the first screen must not flash by.
  const [restoring, setRestoring] = useState(() => typeof window !== "undefined" && openChatId() !== null);
  const [showHistory, setShowHistory] = useState(false);
  const [reporting, setReporting] = useState<{ question: string; answer: string } | null>(null);
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const [mood, setMood] = useState<RoziMoodState>("ready");
  /** What the server is checking right now; replaced by the answer's own list when it arrives. */
  const [live, setLive] = useState<CheckEvent[]>([]);
  const log = useRef<HTMLDivElement>(null);
  // Newest message in view: on each new line, and when the keyboard changes the room, unless older messages are being read.
  const atEnd = useRef(true);
  const toEnd = () => {
    const box = log.current;
    if (!box || box.querySelector(".chat-start")) return; // the first screen is read from the top
    if (box.scrollHeight > box.clientHeight + 1) box.scrollTop = box.scrollHeight;
    else box.lastElementChild?.scrollIntoView({ block: "end" }); // computers: the page scrolls, not the messages
  };
  useEffect(() => { atEnd.current = true; toEnd(); }, [messages, thinking, live]);
  useKeyboardFit(() => { if (atEnd.current) toEnd(); });
  // Like WhatsApp: dragging the messages down puts the keyboard away.
  const touchY = useRef(0);
  // Swiping back (or Android's back) leaves the chat. Only someone with nothing to go back to, such as after opening a
  // link straight here, gets an arrow.
  const [noWayBack, setNoWayBack] = useState(false);
  useEffect(() => { const timer = window.setTimeout(() => setNoWayBack(window.history.length <= 1), 0); return () => window.clearTimeout(timer); }, []);

  // Rozi AI: for signed-in adults who switched it on (Settings → Your data, or the card below). Otherwise — and
  // whenever the AI can't answer — Rozi answers on this phone, exactly as before.
  const [aiChoice, setAiChoice] = useState<RoziAiChoice>(null);
  const [choiceRead, setChoiceRead] = useState(false);
  useEffect(() => {
    const sync = () => { setAiChoice(readRoziAiChoice()); setChoiceRead(true); };
    const timer = window.setTimeout(sync, 0);
    window.addEventListener(ROZI_AI_CHOICE_EVENT, sync);
    return () => { window.clearTimeout(timer); window.removeEventListener(ROZI_AI_CHOICE_EVENT, sync); };
  }, []);
  const adult = isAdultOn(state.profile, currentDate);
  const canUseAi = !isDemo && Boolean(browserClient) && adult;
  const aiOn = canUseAi && aiChoice === "on";
  const offerAi = canUseAi && choiceRead && aiChoice === null;

  // Back on this page in the same visit: continue the conversation that was open. If it's gone (deleted, or someone
  // else signed in) the database returns nothing and the chat simply starts fresh. A question already asked wins.
  useEffect(() => {
    if (!aiOn || !browserClient) return;
    const id = openChatId();
    if (!id) return;
    let cancelled = false;
    void loadConversation(browserClient, id).then((stored) => {
      if (cancelled || !stored || asked.current) return;
      setConversationId(stored.id);
      setMessages((current) => (current.length > 1 ? current : [...current, ...stored.messages.map(storedMessage)]));
    }).catch(() => undefined).finally(() => { if (!cancelled) setRestoring(false); });
    return () => { cancelled = true; };
  }, [aiOn, browserClient]);

  // Rozi actions (Level 3): the latest state of each proposed change, shared by the cards, and "What Rozi changed".
  // null = actions are off on this server (or not loaded): the Changes button stays hidden.
  const { list: listActions } = useRoziAction();
  const [actions, setActions] = useState<RoziAction[] | null>(null);
  const [showActions, setShowActions] = useState(false);
  useEffect(() => {
    if (!aiOn) return;
    let cancelled = false;
    void listActions().then((loaded) => { if (!cancelled) setActions(loaded); });
    return () => { cancelled = true; };
  }, [aiOn, listActions]);
  const actionsContext = useMemo(() => ({
    byId: new Map((actions ?? []).map((action) => [action.id, action])),
    remember: (action: RoziAction) => setActions((current) => [action, ...(current ?? []).filter((item) => item.id !== action.id)]),
    setMood,
  }), [actions]);

  const care = careOf(planningProfile, currentDate);
  const careful = care.mode !== "normal";
  const checkingNow = thinking ? live.find((item) => item.state === "start") : undefined;
  const completed = recordedSessions.filter((item) => item.status === "completed" && item.date <= currentDate).sort((a, b) => a.date.localeCompare(b.date));

  /** The answer worked out on this phone, with what it read. Pain always gets the safety answer first. */
  function phoneAnswer(intent: RoziIntent, question: string, kept = false): Message {
    if (PAIN.test(question) || INDIAN_PAIN.test(question)) return { from: "rozi", text: `I’m sorry, ${name}. Let’s leave it alone today. Stop anything that hurts, and see a health professional if the pain is strong, new or doesn’t settle.\n\nYour check-in can switch today to gentle recovery.`, link: { href: "/today", label: "Open today" } };
    const language = askedInIndian(question);
    if (language) return { from: "rozi", ...languageAnswer(language, { adult, signedIn: !isDemo, aiOn, careful }) };
    return { checked: phoneChecked(intent), ...answer(intent, question, kept) };
  }

  function answer(intent: RoziIntent, question: string, kept: boolean): Message {
    if (DEADLIFT_ACCESS.test(question)) return { from: "rozi", checked: ["your level and workouts"], link: { href: "/settings?section=safety", label: "Open Safety rules" },
      text: deadliftNextLine(deadliftInfo(planningProfile, recordedSessions, { signedIn: !isDemo, trainerLinked: Boolean(state.trainerLinked), today: currentDate })) };
    const weight = state.bodyWeightEntries.at(-1)?.weightKg;
    const tip = tipFor(intent, { adult, health: care.health, signedIn: !isDemo, shared: Boolean(state.profile.buddyAnchor), yoga: state.profile.trainingStyle === "yoga",
      underweight: Boolean(state.profile.heightCm && weight) && bmiBand(bmi(state.profile.heightCm!, weight!)) === "under" });
    if (tip) return { from: "rozi", ...tip };
    switch (intent) {
      case "PLAN_WORKOUT": {
        if (care.mode === "wait") return { from: "rozi", text: "Only easy sessions for now. Today’s is on the Train page: a comfortable walk and slow breathing.", link: { href: "/today", label: "Open Train" } };
        const made = planWorkout(question, planningProfile, undefined, { care });
        if (!made) return { from: "rozi", text: "I couldn’t find moves for that with your equipment. Add equipment in Settings → Your plan, or try another body area.", link: { href: "/settings?section=plan", label: "Your plan" } };
        return { from: "rozi", plan: made, text: `Here’s a ${made.routine.name.replace(" · by Rozi", "").toLowerCase()} for you — ${made.routine.exercises.length} moves, about ${made.minutes} minutes. ${made.note}` };
      }
      case "SWAP_EXERCISE": {
        // "replace squats with lunges": the part after "with/for/to" is the replacement.
        const [, out, wanted] = question.match(/^(.*?)\b(?:with|for|to)\b(.*)$/i) ?? [null, question, ""];
        if (care.mode === "wait") return { from: "rozi", text: "Only easy sessions for now, so there is nothing to swap. If a move doesn’t feel right, leave it out.", link: { href: "/today", label: "Open Train" } };
        const suggestion = swapSuggestion(today, plan, planningProfile, { exercise: out, replacement: wanted || undefined }, care);
        if (suggestion.blocked === "rest-day") return { from: "rozi", text: "Today is a rest day, so there's nothing to swap. You can still train if you like.", link: { href: "/today?extra=1", label: "Train today anyway" } };
        if (suggestion.blocked === "completed") return { from: "rozi", text: "Today's workout is finished, so it stays as you did it. Your next one can be changed before you start.", link: { href: "/today", label: "View session" } };
        if (suggestion.blocked) return { from: "rozi", text: SWAP_BLOCK_TEXT[suggestion.blocked], cards: [swapCard(currentDate, { ...suggestion, from: null })] };
        const notAllowed = suggestion.replacementNotAllowed ? ` ${suggestion.replacementNotAllowed} ${careful ? "doesn’t fit your plan right now" : "needs equipment you don't have set, or is locked for you"}, so here are close matches.` : "";
        return { from: "rozi", cards: [swapCard(currentDate, suggestion)], text: suggestion.from
          ? `Sure! Pick what to do instead of ${suggestion.from.name} — the sets and reps stay the same.${notAllowed}`
          : "Sure — you can swap any exercise. Tap Swap next to the one you want to change." };
      }
      case "HELLO": return { from: "rozi", text: `Hi ${name}! Try one of the questions below.` };
      case "TODAY_WORKOUT":
        if (today?.status === "completed") return { from: "rozi", text: `You already finished today’s ${today.plan.title}. Nice work!`, link: { href: "/today", label: "View session" } };
        if (!plan) return { from: "rozi", text: "Today is a rest day. You can still train if you feel like it.", link: { href: "/today?extra=1", label: "Train today anyway" } };
        return { from: "rozi", text: `Today is ${plan.title}: ${plan.exercises.length} moves, about ${plan.durationMinutes} minutes. Starts with ${plan.exercises.slice(0, 3).map((item) => item.name).join(", ")}.`, link: { href: "/today", label: today?.status === "in_progress" ? "Continue workout" : "Start workout" } };
      case "NEXT_WORKOUT": {
        const next = nextTrainingDate(state.profile, currentDate);
        return next ? { from: "rozi", text: `Your next planned session is ${dateLabel(next)}.`, link: { href: `/today?date=${next}`, label: "Have a look" } } : { from: "rozi", text: "No training days are set yet.", link: { href: "/settings", label: "Choose days" } };
      }
      case "LAST_WORKOUT": {
        const last = completed.at(-1);
        if (!last) return { from: "rozi", text: "You haven’t finished a workout yet. Your first one starts your streak!", link: { href: "/today", label: "Go to Train" } };
        const sets = last.exerciseLogs.reduce((sum, log) => sum + log.sets.filter((set) => set.completed).length, 0);
        return { from: "rozi", text: `Your last workout was ${last.plan.title} on ${dateLabel(last.date)}: ${sets} ${sets === 1 ? "set" : "sets"} done.`, link: { href: `/today?date=${last.date}`, label: "Open it" } };
      }
      case "WEEKLY_WORKOUT_COUNT": {
        const week = weekDates(currentDate);
        const doneOn = doneDates(state.profile, recordedSessions, yogaDays);
        const done = week.filter((date) => doneOn.has(date)).length;
        return { from: "rozi", text: `${done} of ${state.profile.sessionsPerWeek} ${state.profile.trainingStyle === "yoga" ? "yoga days" : "workouts"} done this week.${done >= state.profile.sessionsPerWeek ? " Goal reached!" : ""}` };
      }
      case "STREAK_STATUS": {
        const streak = calculateStreak(state.profile, recordedSessions, currentDate, yogaDays);
        if (streak.repair) return { from: "rozi", text: `Your ${streak.repair.lostStreak}-workout streak is on hold. One workout before ${dateLabel(streak.repair.deadline)} wins it back.`, link: { href: "/streak", label: "See calendar" } };
        return { from: "rozi", text: streak.current > 0 ? `${streak.current} in a row — your best is ${streak.best}. Keep going!` : "No streak yet. Your next workout starts one.", link: { href: "/streak", label: "See calendar" } };
      }
      case "PROGRESS_CHECK": {
        const records = calculatePersonalRecords(completed);
        if (!records.length) return { from: "rozi", text: `You’ve finished ${completed.length} ${completed.length === 1 ? "workout" : "workouts"}. Log weights with your sets and I can show your best lifts.` };
        const top = records.slice(0, 3).map((item) => `${item.exerciseName} ${formatWeight(item.loadKg, weightUnit)} × ${item.reps}`).join("; ");
        return { from: "rozi", text: `${completed.length} workouts so far. Your best lifts: ${top}.`, link: { href: "/progress?view=strength", label: "See progress" } };
      }
      case "MOBILITY_RECOMMENDATION": {
        const pick = suggestionForDay({ hour: hourIn(state.profile.timeZone), restDay: !plan, discomfort: false }) ?? suggestionForDay({ hour: 9, restDay: true });
        return pick ? { from: "rozi", text: `Try “${pick.routine.title}”. ${pick.reason}`, link: { href: `/mobility?routine=${pick.routine.id}`, label: "Open routine" } } : { from: "rozi", text: "Have a look at the stretch routines.", link: { href: "/mobility", label: "Stretch & mobility" } };
      }
      case "WEEKLY_REPORT": {
        const report = weeklyReport(state.profile, recordedSessions, weekDates(currentDate)[0], currentDate, yogaDays);
        return { from: "rozi", text: `This week: ${report.completed} of ${report.planned} planned ${state.profile.trainingStyle === "yoga" ? "yoga days" : `workouts, ${report.sets} sets`}${report.newRecords.length ? `, ${report.newRecords.length} new ${report.newRecords.length === 1 ? "record" : "records"}` : ""}. ${report.rozi}`, link: { href: "/report", label: "Open your week" } };
      }
      case "MUSCLE_RECOVERY": {
        const recovery = muscleRecovery(recordedSessions, currentDate);
        return { from: "rozi", text: `${readyCount(recovery)} of 6 muscle groups are ready. ${recoveryLine(recovery)}`, link: { href: "/recovery", label: "Open recovery map" } };
      }
      case "WATER": return { from: "rozi", text: "Your water card on Home shows today’s target and how much you’ve had. Little sips through the day work best.", link: { href: "/", label: "Go to Home" } };
      case "BODY_GOAL_PROGRESS": {
        const entries = state.bodyWeightEntries;
        const latest = entries.at(-1);
        if (!latest) return { from: "rozi", text: "No weight logged yet. Add one on the Progress page and I’ll track it.", link: { href: "/progress?view=body#body", label: "Add weight" } };
        const first = entries[0];
        const change = Math.round((latest.weightKg - first.weightKg) * 10) / 10;
        const value = state.profile.heightCm ? bmi(state.profile.heightCm, latest.weightKg) : null;
        const band = value ? bmiBand(value) : null;
        return { from: "rozi", text: `Latest weight ${formatWeight(latest.weightKg, weightUnit)} (${dateLabel(latest.measuredOn)})${entries.length > 1 ? `, ${change > 0 ? "+" : ""}${formatWeight(change, weightUnit)} since ${dateLabel(first.measuredOn)}` : ""}${value ? `. BMI ${value.toFixed(1)}${band ? ` (${BMI_BAND_LABEL[band].toLowerCase()})` : ""}` : ""}.`, link: { href: "/progress?view=body#body", label: "See Body & BMI" } };
      }
      default: {
        const exercise = exerciseAsked(question, { planningProfile, sessions: recordedSessions });
        if (exercise) {
          const card = exerciseCard(exercise, planningProfile);
          return { from: "rozi", cards: [card], checked: ["the exercise library"], text: card.steps.length
            ? `Here’s the ${exercise.name.toLowerCase()}.${card.cues[0] ? ` Remember: ${card.cues[0].charAt(0).toLowerCase()}${card.cues[0].slice(1).replace(/\.$/, "")}.` : ""}`
            : `I can’t show the ${exercise.name.toLowerCase()} yet, but here’s what’s left.` };
        }
        if (kept) return { from: "rozi", text: "I answer questions about training here on your phone, so they fit your plan. Ask me in one full sentence, such as:\n\n• Plan me a 20 min leg workout\n• Swap an exercise\n• Show me the wall push-up\n\nFor anything about your health, please ask your doctor." };
        return { from: "rozi", text: "I’m still learning that one. I can show you any exercise, or answer about today’s workout, your last workout, this week, your streak, progress, stretches and weight." };
      }
    }
  }

  function ask(text: string) {
    const question = text.trim().slice(0, MAX_MESSAGE_LENGTH);
    if (!question || thinking) return;
    asked.current = true;
    setMessages((current) => [...current, { from: "me", text: question }]);
    setDraft("");
    setThinking(true);
    setMood("thinking");
    setLive([]);
    const show = (reply: Message) => {
      setMessages((current) => [...current, reply]);
      setThinking(false);
      const offers = reply.plan || reply.cards?.some((card) => card.type === "action" && card.action.status === "awaiting_approval");
      setMood(PAIN.test(question) ? "caring" : offers ? "suggesting" : "ready");
    };
    const keep = (): Message => ({ ...phoneAnswer(detectIntent(question), question, true), source: "care" });
    if (!aiOn || !browserClient || keptOnPhone(care, question)) {
      // A short "thinking" moment with Rozi, so the answer feels like a reply (the answer itself is instant).
      const reply = aiOn ? keep() : phoneAnswer(detectIntent(question), question);
      window.setTimeout(() => show(reply), 650);
      return;
    }
    const client = browserClient;
    const onCheck = (event: CheckEvent) => setLive((current) => {
      const known = current.some((item) => item.label === event.label);
      if (event.state === "failed") return current.filter((item) => item.label !== event.label || item.state === "done");
      return known ? current.map((item) => (item.label === event.label && item.state !== "done" ? event : item)) : [...current, event];
    });
    void askRoziAi(client, question, fetch, conversationId, onCheck).then((result) => {
      let reply: Message;
      if (result.conversationId) keepConversation(result.conversationId);
      if (result.ok && careful && result.cards.some(offersTraining)) {
        // The server doesn't know about the careful plan: its suggestion is not shown.
        reply = keep();
      } else if (result.ok) {
        const plan = result.cards.find((card) => card.type === "plan");
        reply = { from: "rozi", text: result.text, cards: result.cards, checked: result.checked, source: "ai", ...(plan?.type === "plan" ? { plan: plan.plan } : {}) };
      } else if (!result.fallback) {
        reply = { from: "rozi", text: result.message };
      } else {
        const intent = detectIntent(question);
        reply = { ...phoneAnswer(intent, question), source: "phone" };
        // The question is already in history: save the on-phone answer next to it.
        if (result.conversationId) void saveReply(client, result.conversationId, { text: reply.text, intent, source: "phone" });
      }
      show(reply);
    });
  }

  /** The open conversation, kept for this visit so leaving the chat and coming back continues it. */
  function keepConversation(id: string | null) {
    setConversationId(id);
    try { if (id) window.sessionStorage.setItem(OPEN_CHAT_KEY, id); else window.sessionStorage.removeItem(OPEN_CHAT_KEY); } catch { /* storage blocked: the chat starts fresh next time */ }
  }

  /** Starts a fresh chat (the current one stays in history). */
  function newChat() {
    keepConversation(null);
    setMessages([greeting]);
    setMood("ready");
    setDraft("");
  }

  /** Opens a saved conversation from history. */
  async function openConversation(id: string) {
    if (!browserClient) return;
    setShowHistory(false);
    const stored = await loadConversation(browserClient, id);
    if (!stored) { setNotice("That chat couldn't be opened."); return; }
    keepConversation(stored.id);
    setMessages([greeting, ...stored.messages.map(storedMessage)]);
  }

  /** Uses Rozi's plan as today's workout (same rules as My routines), or saves it: after the person confirmed on the card. */
  async function choosePlan(plan: RoziPlan, choice: "start" | "save"): Promise<PlanOutcome> {
    if (choice === "save") {
      const client = isDemo ? null : browserClient;
      const routines = { href: "/routines", link: "My routines" };
      let saved;
      try { saved = await saveRoutine(client, { ...plan.routine, id: newLocalId() }); }
      catch (error) { return { ok: false, note: error instanceof Error ? error.message : "That couldn’t be saved." }; }
      // Read it back: "Done" only when it is really there.
      const found = await loadRoutines(client).then((list) => list.some((item) => item.id === saved.id), () => false);
      return found ? { ok: true, note: `“${saved.name}” is in My routines.`, ...routines }
        : { ok: false, unsure: true, note: "It was sent, but couldn’t be checked. Look in My routines before saving it again.", ...routines };
    }
    const now = sessionForDate(getState(), currentDate);
    if (now && now.status !== "planned") return { ok: false, note: now.status === "completed" ? "You already trained today. Save it as a routine for another day." : "A workout is already in progress today." };
    const session: WorkoutSession = { id: now?.id ?? (state.mode === "demo" ? `demo-${currentDate}-planned` : crypto.randomUUID()), date: currentDate, status: "planned", plan: routinePlan(plan.routine, currentDate), exerciseLogs: [] };
    const saved = await upsertSession(session);
    return saved && sessionForDate(getState(), currentDate)?.plan.title === session.plan.title
      ? { ok: true, note: "It’s today’s workout now.", href: "/today", link: "Open today’s workout" }
      // The app keeps it on this phone and tries again by itself.
      : { ok: false, unsure: true, note: "It’s on this phone, but not saved to your account yet. RozFit keeps trying.", href: "/today", link: "Open today’s workout" };
  }

  /** Nothing asked yet: Rozi with a speech bubble and four questions (the owner's pick 3B, 2026-12-25). */
  const fresh = messages.length === 1 && !thinking && !(restoring && canUseAi && (!choiceRead || aiOn));

  return (
    <RoziActionsContext.Provider value={actionsContext}>
    <section className="rozi-chat">
      <header className="rozi-chat-top">
        {noWayBack && <button type="button" className="icon-button rozi-back" aria-label="Go to Home" onClick={() => router.push("/")}><ArrowLeft aria-hidden="true" /></button>}
        {aiOn && <button type="button" className="icon-button" aria-label="Past chats" aria-expanded={showHistory} onClick={() => setShowHistory(true)}><Menu aria-hidden="true" /></button>}
        <div className="rozi-chat-who">
          {/* eslint-disable-next-line @next/next/no-img-element -- small static Rozi face */}
          <img src={`/rozi/faces/v1/${MOODS[mood].face}.webp`} alt="" width={48} height={48} className={`rozi-chat-avatar ${mood === "thinking" || mood === "saving" ? "busy" : ""}`} />
          <div><h1 className="rozi-chat-title">Rozi</h1><small role="status">{checkingNow ? `Checking ${checkingNow.label}` : MOODS[mood].line}</small></div>
        </div>
        {aiOn && actions !== null && <button type="button" className="rozi-activity" onClick={() => { setShowActions(true); void listActions().then((loaded) => { if (loaded) setActions(loaded); }); }}>Activity</button>}
      </header>
      <div ref={log} className="chat-log" aria-live="polite"
        onScroll={(event) => { const box = event.currentTarget; atEnd.current = box.scrollHeight - box.scrollTop - box.clientHeight < 80; }}
        onTouchStart={(event) => { touchY.current = event.touches[0].clientY; }}
        onTouchMove={(event) => { if (event.touches[0].clientY - touchY.current > 40 && document.activeElement instanceof HTMLInputElement) document.activeElement.blur(); }}>
        {fresh && <div className="chat-start">
          <div className="chat-start-say">
            <LivingRozi picture="/rozi/point.webp" size={138} />
            <div><h2>{greeting.title}</h2><p>{greeting.text}</p></div>
          </div>
          <div className="chat-start-rows" role="group" aria-label="Questions to start with">
            {STARTERS.map(({ question, Icon, tint }) => <button key={question} type="button" onClick={() => ask(question)}><i className={tint} aria-hidden="true"><Icon /></i><strong>{question}</strong><ChevronRight aria-hidden="true" /></button>)}
          </div>
        </div>}
        {!fresh && messages.map((message, index) => {
          // An AI suggestion from before the careful plan (an older chat): the words stay, its buttons don't.
          const hidden = careful && message.source === "ai" && Boolean(message.cards?.some(offersTraining));
          const cards = hidden ? message.cards!.filter((card) => !offersTraining(card)) : message.cards;
          return (
          <div key={index} className={`chat-row ${message.from}`}>
            {Boolean(message.checked?.length) && <ul className="chat-checked">{message.checked!.map((label) => <li key={label}><i><Check aria-hidden="true" /></i>Checked {label}</li>)}</ul>}
            <div className="chat-bubble">
              {message.title && <strong>{message.title}</strong>}
              <p>{message.text}</p>
              {message.link && <Link href={message.link.href} className="chat-link">{message.link.label} <ArrowRight aria-hidden="true" /></Link>}
              {message.source === "ai" && <span className="rozi-ai-tag"><Sparkles aria-hidden="true" /> Answered with AI</span>}
              {message.source === "phone" && <span className="rozi-ai-tag"><Smartphone aria-hidden="true" /> Answered on your phone. Rozi AI is busy</span>}
              {message.source === "care" && <span className="rozi-ai-tag"><Smartphone aria-hidden="true" /> Answered on your phone, to fit your plan</span>}
              {hidden && <span className="rozi-ai-tag"><Smartphone aria-hidden="true" /> The suggestion is hidden: it may not fit your plan now</span>}
            </div>
            {message.plan && !hidden && <RoziPlanCard plan={message.plan} reopened={message.reopened} onChoose={(choice) => choosePlan(message.plan!, choice)}
              startNote={plan ? `This replaces today’s planned ${plan.title.split(" · ")[0]}.` : "This becomes today’s workout."} />}
            {cards && <RoziCards cards={cards} />}
            {message.source === "ai" && <button type="button" className="text-button rozi-report" onClick={() => setReporting({ question: messages.slice(0, index).findLast((item) => item.from === "me")?.text ?? "", answer: message.text })}><Flag aria-hidden="true" /> Report this answer</button>}
          </div>
          );
        })}
        {offerAi && <section className="rozi-optin" aria-label="Rozi AI">
          <h3><Sparkles aria-hidden="true" /> Smarter answers from Rozi</h3>
          <p>Rozi can use an AI model (Groq or Google Gemini) to understand any question and explain your training. To answer, it sends your question and only the workout details it needs — like sets, weights, height and body weight. Never your name, email or phone.</p>
          <p>AI providers may keep questions for a while to run and improve their service. You can switch this off anytime in Settings → Your data.</p>
          <div className="rozi-optin-actions">
            <button type="button" className="button button-primary small" onClick={() => saveRoziAiChoice("on")}><Sparkles aria-hidden="true" /> Turn on Rozi AI</button>
            <button type="button" className="button button-subtle small" onClick={() => saveRoziAiChoice("off")}>Not now</button>
          </div>
        </section>}
        {thinking && <ul className="chat-checked">
          {live.map((item) => <li key={item.label}>{item.state === "done" ? <><i><Check aria-hidden="true" /></i>Checked {item.label}</> : <><i className="spin" />Checking {item.label}…</>}</li>)}
          {live.every((item) => item.state === "done") && <li><i className="spin" />Thinking…</li>}
        </ul>}
        <div className="rozi-chat-end" />
      </div>
      {reporting && <RoziReportSheet {...reporting} onClose={() => setReporting(null)} />}
      {showActions && <RoziActionsSheet actions={actions} onClose={() => setShowActions(false)} />}
      {showHistory && browserClient && <RoziHistorySheet client={browserClient} today={currentDate} currentId={conversationId}
        onOpen={(id) => void openConversation(id)} onDeleted={(id) => { if (id === null || id === conversationId) newChat(); }} onNew={() => { newChat(); setShowHistory(false); }} onClose={() => setShowHistory(false)} />}
      <div className="chat-foot">
        {fresh && <div className="chat-suggestions" role="group" aria-label="More questions">{SUGGESTED_QUESTIONS.filter((question) => !STARTERS.some((item) => item.question === question)).map((question) => <button key={question} type="button" className="chip" onClick={() => ask(question)}>{question}</button>)}</div>}
        <form className="chat-input" onSubmit={(event) => { event.preventDefault(); ask(draft); }}>
          <input value={draft} maxLength={MAX_MESSAGE_LENGTH} onChange={(event) => setDraft(event.target.value)} placeholder="Ask Rozi…" aria-label="Ask Rozi" />
          <button type="submit" className="icon-button" aria-label="Send" disabled={!draft.trim()}><ArrowUp aria-hidden="true" /></button>
        </form>
      </div>
    </section>
    </RoziActionsContext.Provider>
  );
}
