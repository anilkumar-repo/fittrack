import assert from "node:assert/strict";
import test from "node:test";
import { detectIntent } from "./rozi-chat.ts";
import { askedInIndian, INDIAN_PAIN, languageAnswer, tipFor, type TipContext } from "./rozi-tips.ts";
import { weeksWithRozfit } from "./program.ts";

const adult: TipContext = { adult: true, health: false, underweight: false, signedIn: true, shared: false, yoga: false };

test("the questions Rozi missed in the user test are understood", () => {
  const asks: Record<string, string[]> = {
    FAT_LOSS: ["How do I lose belly fat", "how to lose weight fast?", "I want to lose 5 kg", "burn fat", "best way to reduce tummy", "weight loss tips"],
    CHANGE_DAYS: ["Change my days", "How do I change my training days?", "which days should I train", "move my workout days"],
    CHANGE_EQUIPMENT: ["change my equipment", "I don't have dumbbells", "I bought a bench", "how do I add equipment"],
    REMINDERS: ["turn off reminders", "Remind me to train", "I get no notifications"],
    HOW_TO_START: ["How do I start?", "how to begin exercising", "I'm new here", "how do I get started"],
    FOOD_TIPS: ["What should I eat?", "what to eat before my workout today", "how much protein do I need", "give me a diet plan for 7 days"],
  };
  for (const [intent, questions] of Object.entries(asks)) for (const question of questions) assert.equal(detectIntent(question), intent, question);
});

test("questions that worked before still get the same kind of answer", () => {
  const same: Record<string, string> = {
    "How is my weight going": "BODY_GOAL_PROGRESS", "How much weight did I lose?": "BODY_GOAL_PROGRESS", "How many workouts this week?": "WEEKLY_WORKOUT_COUNT",
    "swap the bench press": "SWAP_EXERCISE", "change my workout": "SWAP_EXERCISE", "Give me a 30 min chest workout": "PLAN_WORKOUT", "Plan me a workout with no equipment": "PLAN_WORKOUT",
    "What should I do today": "TODAY_WORKOUT", "how do I start deadlifts": "UNKNOWN", "Give me a 20 min workout before breakfast": "PLAN_WORKOUT", "Is my chest recovered?": "MUSCLE_RECOVERY",
  };
  const old = /^(CHANGE_|REMINDERS|HOW_TO|FAT_LOSS|FOOD_TIPS)/;
  for (const question of ["What was my best set in the last 30 days?", "Remind me what I did last week", "Which days did I miss?", "How did I do over the past 7 days", "what's a good exercise for my belly"]) assert.doesNotMatch(detectIntent(question), old, question);
  for (const [question, intent] of Object.entries(same)) assert.equal(detectIntent(question), intent, question);
});

test("weight-loss advice only for adults without a health switch who aren't underweight", () => {
  const advice = /eat a little less|walk more/i;
  assert.match(tipFor("FAT_LOSS", adult)!.text, advice);
  for (const patch of [{ adult: false }, { health: true }, { underweight: true }]) assert.doesNotMatch(tipFor("FAT_LOSS", { ...adult, ...patch })!.text, advice);
  // The answer can be saved with the chat, so it never says a switch is on.
  assert.doesNotMatch(tipFor("FAT_LOSS", { ...adult, health: true })!.text, /pregnan|condition/i);
  for (const now of [adult, { ...adult, adult: false }]) assert.doesNotMatch(tipFor("FOOD_TIPS", now)!.text, /calori|eat less|lose|kcal|\bgrams?\b/i);
  assert.equal(tipFor("TODAY_WORKOUT", adult), null);
});

test("Hindi and Telugu, in either letters, get a clear answer in both languages", () => {
  for (const question of ["मेरा वर्कआउट क्या है?", "mera workout kya hai", "pet ki charbi kaise kam karun"]) assert.equal(askedInIndian(question), "Hindi", question);
  for (const question of ["నా వ్యాయామం ఏమిటి?", "naa workout enti", "baruvu ela taggali"]) assert.equal(askedInIndian(question), "Telugu", question);
  for (const question of ["How do I lose belly fat", "What’s my workout today?", "I feel stiff, what should I stretch?", "Ela asked me to train", "hola", "¿Qué hago hoy?"]) assert.equal(askedInIndian(question), null, question);
  assert.match(languageAnswer("Hindi", { adult: true, signedIn: true, aiOn: false }).text, /अंग्रेज़ी[\s\S]*in English[\s\S]*Rozi AI can answer in Hindi/);
  assert.doesNotMatch(languageAnswer("Telugu", { adult: false, signedIn: true, aiOn: false }).text, /Rozi AI/, "Rozi AI is for adults");
  for (const pain of ["मुझे घुटने में दर्द है", "ghutne me dard hai", "మోకాలి నొప్పి", "naaku noppi undi"]) assert.match(pain, INDIAN_PAIN);
});

test("week 1 with RozFit on day one, and it keeps counting after a year", () => {
  assert.deepEqual(["2026-12-20", "2026-12-28", "2027-01-03", "2027-01-04", "2028-01-10"].map((date) => weeksWithRozfit("2026-12-28", date)), [1, 1, 1, 2, 55]);
});
