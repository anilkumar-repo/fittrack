import type { RoziIntent } from "./rozi-chat.ts";

/**
 * Rozi's general answers without AI (2026-12-28): fixed text for the questions people asked most in the user test.
 * General tips only: no diet plans, no numbers to eat, and no weight-loss advice for anyone not known to be 18.
 */
export interface TipContext {
  /** Known to be 18 or older. */
  adult: boolean;
  /** A health switch is on. The answer can be saved with the chat, so it never says so. */
  health: boolean;
  /** Latest BMI is below the healthy range. */
  underweight: boolean;
  signedIn: boolean;
  /** Goal and days are shared in Train together. */
  shared: boolean;
  yoga: boolean;
}
export interface Tip { text: string; link?: { href: string; label: string } }

const TRAIN = { href: "/today", label: "Open Train" };
const PLAN = { href: "/settings?section=plan", label: "Your plan" };

export function tipFor(intent: RoziIntent, now: TipContext): Tip | null {
  switch (intent) {
    case "FAT_LOSS":
      if (!now.adult) return { text: "I only give weight-loss tips to adults, and I don’t know that you are 18 or over. Moving most days, regular meals and good sleep are what a growing body needs. If your weight worries you, talk to a parent or a doctor.", link: TRAIN };
      if (now.health) return { text: "I’d leave weight loss to your doctor. Gentle movement, regular meals and good sleep are a fine plan for now.", link: TRAIN };
      if (now.underweight) return { text: "Your last weight is below the healthy range for your height, so I won’t suggest losing any. Strength training and regular meals will help you more. If you are losing weight without trying, see a doctor.", link: TRAIN };
      return { text: "Nobody can choose where fat goes first, so belly exercises alone don’t shrink the belly. What helps:\n\n• Do your planned strength workouts, so you keep your muscle.\n• Walk more every day.\n• Eat a little less than usual, mostly home-cooked food, with protein and vegetables in each meal.\n• Sleep well.\n\nSlow and steady is best. You can choose the goal “Lose weight” in Settings.", link: PLAN };
    case "FOOD_TIPS":
      return { text: `Some simple tips:\n\n• Eat regular meals; don’t skip them.\n• Have protein in each meal, such as eggs, dal, curd, paneer, fish or chicken.\n• Fill about half your plate with vegetables and fruit.\n• Have a light snack 1–2 hours before training if you feel low.\n• Drink water through the day.\n\nI can’t make a diet plan. ${now.adult ? "A doctor or dietitian can, and should if you have a health condition." : "If food worries you, talk to a parent or a doctor."}` };
    case "CHANGE_DAYS":
      return now.shared
        ? { text: "Your days are shared with your training buddies, so you change them together in Train together.", link: { href: "/buddies", label: "Train together" } }
        : { text: "Open Settings → Your plan, tap the days you want under Training days, then tap Save. Days you already did stay as they are.", link: PLAN };
    case "CHANGE_EQUIPMENT":
      return { text: "Open Settings → Your plan and tick what you have under Equipment, then tap Save. Your next workouts use only what is ticked. For one move today, tap Swap next to it.", link: PLAN };
    case "REMINDERS":
      return now.signedIn
        ? { text: "Open Settings → Notifications to turn reminders on or off and choose the time.", link: { href: "/settings?section=notifications", label: "Notifications" } }
        : { text: "Reminders need an account, so sign in first. Then turn them on in Settings → Notifications.", link: { href: "/sign-in", label: "Sign in" } };
    case "HOW_TO_START":
      return now.yoga
        ? { text: "Open Yoga and pick a short beginner flow. Go slowly, breathe, and rest whenever you like. Two or three short flows a week is a great start.", link: { href: "/yoga", label: "Open Yoga" } }
        : { text: "Start small:\n\n1. Open Train and tap Start workout.\n2. Tell me your energy, then follow one move at a time.\n3. Tap a move’s picture to see how it’s done.\n\nPick light weights, or none. You should feel you could do 2–3 more reps. Rest days are part of the plan.", link: TRAIN };
    default: return null;
  }
}

// Common words, typed in English letters. Two of them make it that language; one alone could be a name or English.
const HINDI = /\b(kaise|kya|mujhe|mera|meri|mere|karna|karun|karoon|kare|karein|karo|kitna|kitne|kitni|kab|ghatana|ghataye|ghataun|vajan|wajan|nahi|nahin|hai|hain|chahiye|aaj|kaun|konsa|kaunsa|dard|batao|khana|khau)\b/g;
const TELUGU = /\b(ela|enti|emiti|naaku|naku|naa|cheyali|cheyyali|cheyyala|cheyala|baruvu|taggali|tagga|taggadam|kavali|eppudu|ekkada|enduku|nenu|roju|noppi|entha|enni|tinali|cheppu|unnayi|undi)\b/g;

/** Hindi or Telugu, in its own letters or typed in English ones; null for anything else. */
export function askedInIndian(question: string): "Hindi" | "Telugu" | null {
  if (/[ఀ-౿]/.test(question)) return "Telugu";
  if (/[ऀ-ॿ]/.test(question)) return "Hindi";
  const text = question.toLowerCase();
  if (new Set(text.match(TELUGU)).size >= 2) return "Telugu";
  return new Set(text.match(HINDI)).size >= 2 ? "Hindi" : null;
}

/** Pain in Hindi or Telugu gets the safety answer, like pain in English. */
export const INDIAN_PAIN = /दर्द|चोट|चक्कर|నొప్పి|దెబ్బ|గాయం|కళ్లు తిరుగు|\b(dard|chot|chakkar|noppi)\b/i;

const IN_ENGLISH = {
  Hindi: "यहाँ मेरे जवाब अभी सिर्फ़ अंग्रेज़ी में हैं।",
  Telugu: "ఇక్కడ నా సమాధానాలు ప్రస్తుతం ఇంగ్లీష్‌లో మాత్రమే ఉన్నాయి.",
};

export function languageAnswer(language: "Hindi" | "Telugu", now: Pick<TipContext, "adult" | "signedIn"> & { aiOn: boolean; careful?: boolean }): Tip {
  const start = `${IN_ENGLISH[language]}\n\nMy basic answers are in English for now. Try “What’s my workout today?”`;
  // On a careful plan the AI doesn't answer in their language either (rozi-care.ts), so it isn't offered.
  if (now.careful) return { text: start };
  if (now.aiOn) return { text: `${start}\n\nRozi AI can answer in ${language}, but it isn’t available right now. Try again in a while.` };
  if (!now.adult) return { text: start };
  return now.signedIn
    ? { text: `${start}\n\nRozi AI can answer in ${language}. Turn it on in Settings → Your data.`, link: { href: "/settings?section=data", label: "Turn on Rozi AI" } }
    : { text: `${start}\n\nRozi AI can answer in ${language}. Sign in first, then turn it on in Settings → Your data.`, link: { href: "/sign-in", label: "Sign in" } };
}
