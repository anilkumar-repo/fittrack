import type { Care } from "./care.ts";
import type { RoziCard } from "./rozi-ai/cards.ts";
import { askedInIndian, INDIAN_PAIN } from "./rozi-tips.ts";

/**
 * Rozi AI runs on a server that is never told about the health answers (they stay on this phone), so it could offer a
 * workout that doesn't fit someone who is pregnant, has a health condition or is on the gentle plan. For them:
 * questions about training are answered on the phone, and an AI suggestion that would change the training is not shown.
 */
const TRAINING = /\b(work(ing)? ?outs?|sessions?|routines?|program\w*|plan\w*|schedule|train\w*|exercis\w*|moves?|movements?|sets?|reps?|rest day|cardio|hiit|gym|yoga|pilates|mobility|stretch\w*|warm ?ups?|cool ?downs?|muscles?|strength|strong\w*|weights?|lift\w*|dumb-?bells?|barbells?|kettlebells?|bands?|machines?|run|running|jog\w*|walk\w*|swim\w*|cycl\w*|jump\w*|climb\w*|squat\w*|lunge\w*|press\w*|bench\w*|deadlift\w*|rdls?|rows?|rowing|curls?|push-? ?ups?|pull-? ?ups?|chin-? ?ups?|planks?|crunch\w*|sit-? ?ups?|dips?|thrusts?|bridges?|raises?|burpees?|legs?|chest|arms?|shoulders?|biceps?|triceps?|glutes?|hips?|core|abs|belly|tummy|upper ?body|lower ?body|full ?body)\b/i;
/** "Make it shorter", "swap it", "something else": about the workout they were just talking about. */
const CHANGE = /\b(swap\w*|replac\w*|switch\w*|substitut\w*|customi[sz]\w*|chang\w*|instead|different|another|alternativ\w*|shorter|longer|harder|easier|heavier|lighter|tough\w*|more intense|make (it|this|that|me)|give me|\d+ ?min\w*|start (it|this|that)|do (it|this|that))\b/i;
/** What they told the phone, or a pain: not for the AI either. */
const HEALTH = /\b(pregnan\w*|baby|trimester|postpartum|c-?section|doctor|surger\w*|operation|heart|blood pressure|bp|diabet\w*|asthma\w*|arthrit\w*|osteopor\w*|thyroid|pcos|hernia|condition|medic\w*|pain\w*|hurt\w*|injur\w*|ach(e|es|ing)|dizz\w*|faint\w*|sore)\b/i;

/** Whether this question is answered on the phone although Rozi AI is on. */
export function keptOnPhone(care: Care, question: string): boolean {
  return care.mode !== "normal" && (TRAINING.test(question) || CHANGE.test(question) || HEALTH.test(question) || INDIAN_PAIN.test(question)
    // The words above are English: in Hindi or Telugu there is no telling, so all of it stays here.
    || askedInIndian(question) !== null);
}

/** An AI card that offers training (new, changed or planned), as opposed to one about what is done. */
export function offersTraining(card: RoziCard): boolean {
  if (card.type === "action") return ["swap_exercise", "start_plan_today", "save_routine"].includes(card.action.type);
  return card.type === "plan" || card.type === "swap" || card.type === "goal" || (card.type === "workout" && card.status === "planned");
}
