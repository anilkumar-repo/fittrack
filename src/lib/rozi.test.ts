import { existsSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import { createDemoState } from "./demo-data.ts";
import { generateWorkout } from "./planner.ts";
import { calculateStreak, effortMood, energyMood, ROZI_MOODS, roziMoment, roziPicture, winsForWorkout } from "./rozi.ts";
import type { WorkoutSession } from "./types";

// Training on Monday, Wednesday and Friday. 2026-11-02 is a Monday.
const profile = { ...createDemoState().profile, trainingDays: [1, 3, 5], trainingStartDate: "2026-11-02", sessionsPerWeek: 3 };
function done(date: string, extra: Partial<WorkoutSession> = {}): WorkoutSession {
  const plan = generateWorkout({ date, profile: { ...profile, trainingDays: [0, 1, 2, 3, 4, 5, 6] }, sessions: [] });
  assert.ok(plan);
  return { id: date, date, status: "completed", plan, exerciseLogs: [], ...extra };
}

test("every Rozi picture exists", () => {
  for (const mood of ROZI_MOODS) assert.ok(existsSync(new URL(`../../public${roziPicture(mood)}`, import.meta.url)), `missing ${mood}`);
});

test("rest days never break a streak and today's workout is not missed until the day is over", () => {
  const sessions = [done("2026-11-02"), done("2026-11-04"), done("2026-11-06")];
  const sunday = calculateStreak(profile, sessions, "2026-11-08");
  assert.equal(sunday.current, 3);
  assert.equal(sunday.broken, false);
  const mondayMorning = calculateStreak(profile, sessions, "2026-11-09");
  assert.equal(mondayMorning.current, 3);
  assert.equal(mondayMorning.todayPlanned, true);
  assert.equal(mondayMorning.todayDone, false);
});

test("a missed training day breaks the streak, and a workout within 7 days repairs it", () => {
  const sessions = [done("2026-11-02"), done("2026-11-04")];
  const after = calculateStreak(profile, sessions, "2026-11-07");
  assert.equal(after.current, 0);
  assert.equal(after.broken, true);
  assert.equal(after.best, 2);
  assert.deepEqual(after.repair, { lostStreak: 2, deadline: "2026-11-13" });
  assert.match(roziMoment({ streak: after, hour: 10, name: "P" }).message, /win back your 2-workout streak/);
  const repaired = calculateStreak(profile, [...sessions, done("2026-11-09")], "2026-11-09");
  assert.equal(repaired.current, 3);
  assert.equal(repaired.broken, false);
  assert.equal(repaired.repairedToday, true);
  assert.equal(roziMoment({ streak: repaired, todaySession: done("2026-11-09"), hour: 10, name: "P" }).title, "Streak repaired!");
  // Too late to repair: the next workout starts a new streak (a comeback).
  const fresh = calculateStreak(profile, [...sessions, done("2026-11-20")], "2026-11-20");
  assert.equal(fresh.current, 1);
  assert.equal(fresh.comebackToday, true);
});

test("a brand-new person who has not trained yet is never shown as grumpy", () => {
  const streak = calculateStreak(profile, [], "2026-11-07");
  assert.equal(streak.broken, false);
  assert.notEqual(roziMoment({ streak, hour: 10, name: "Priya" }).mood, "grumpy");
});

test("day 1 in the evening: Rozi is ready to train, not worried (nothing is at risk yet)", () => {
  const streak = calculateStreak(profile, [], "2026-11-04");
  const moment = roziMoment({ streak, hour: 19, name: "Priya" });
  assert.notEqual(moment.mood, "streak-risk");
  assert.equal(moment.mood, "train-evening");
});

test("Rozi's mood follows the day: done, at risk, broken, care, rest, and time of day", () => {
  const base = calculateStreak(profile, [done("2026-11-02")], "2026-11-04");
  assert.equal(roziMoment({ streak: base, hour: 8, name: "P" }).mood, "train-morning");
  assert.equal(roziMoment({ streak: base, hour: 14, name: "P" }).mood, "train-afternoon");
  assert.equal(roziMoment({ streak: base, hour: 18, name: "P" }).mood, "streak-risk");
  const restDay = calculateStreak(profile, [done("2026-11-02")], "2026-11-03");
  // Rest days follow the clock: morning stretch, afternoon water, evening rest, night sleep.
  assert.equal(roziMoment({ streak: restDay, hour: 10, name: "P" }).mood, "rest-morning");
  assert.equal(roziMoment({ streak: restDay, hour: 14, name: "P" }).mood, "rest-afternoon");
  assert.equal(roziMoment({ streak: restDay, hour: 19, name: "P" }).mood, "rest-evening");
  assert.equal(roziMoment({ streak: restDay, hour: 22, name: "P" }).mood, "night");
  assert.equal(roziMoment({ streak: restDay, hour: 22, name: "P" }).mood, "night");
  const broken = calculateStreak(profile, [done("2026-11-02")], "2026-11-05");
  assert.equal(roziMoment({ streak: broken, hour: 10, name: "P" }).mood, "grumpy");
  const longBreak = calculateStreak(profile, [done("2026-11-02")], "2026-11-27");
  assert.equal(roziMoment({ streak: longBreak, hour: 10, name: "P" }).mood, "comeback");
  const pain = done("2026-11-04", { status: "planned", checkIn: { energy: 3, soreness: 1, pain: true, recovery: 3, discomfort: "", note: "" } });
  assert.equal(roziMoment({ streak: base, todaySession: pain, hour: 10, name: "P" }).mood, "care");
  const finished = calculateStreak(profile, [done("2026-11-02"), done("2026-11-04")], "2026-11-04");
  assert.equal(roziMoment({ streak: finished, todaySession: done("2026-11-04"), hour: 10, name: "P" }).mood, "done-day");
  assert.equal(roziMoment({ streak: finished, todaySession: done("2026-11-04"), hour: 10, name: "P", wins: { newRecord: true, bigMilestone: false, milestone: false, earned: [] } }).mood, "personal-record");
});

test("finds badges first earned by a workout", () => {
  const first = winsForWorkout([done("2026-11-02")], "2026-11-02", 3);
  assert.deepEqual(first.earned, ["first-workout"]);
  assert.equal(first.milestone, true);
  assert.equal(first.bigMilestone, false);
  const second = winsForWorkout([done("2026-11-02"), done("2026-11-04")], "2026-11-04", 3);
  assert.equal(second.milestone, false);
});

test("the energy slider maps 1–5 to Rozi's energy pictures", () => {
  assert.equal(energyMood(1), "energy-1");
  assert.equal(energyMood(5), "energy-5");
  assert.equal(energyMood(9), "energy-5");
});

test("Rozi moves to match the moment: wave hello, sleep at night, cheer on a finish", async () => {
  const { roziMotion } = await import("./rozi.ts");
  assert.equal(roziMotion("hello"), "wave");
  assert.equal(roziMotion("train-morning"), "wave");
  assert.equal(roziMotion("rest-morning"), "yawn");
  assert.equal(roziMotion("done-night"), "sleep");
  assert.equal(roziMotion("done-day"), "cheer");
  assert.equal(roziMotion("trophy"), "cheer");
  assert.equal(roziMotion("chat-thinking"), "think");
  assert.equal(roziMotion("water"), "float");
  for (const mood of ROZI_MOODS) assert.match(roziMotion(mood), /^(wave|yawn|sleep|cheer|think|pop|float)$/);
});

test("with the streak already on screen, a finished day doesn't repeat it", () => {
  const streak = calculateStreak(profile, [done("2026-11-02"), done("2026-11-04")], "2026-11-04");
  for (const wins of [undefined, { newRecord: true, bigMilestone: false, milestone: false, earned: [] }]) for (const hour of [10, 22]) {
    const input = { streak, todaySession: done("2026-11-04"), hour, name: "P", wins };
    assert.match(roziMoment(input).message, /in a row/);
    assert.doesNotMatch(roziMoment({ ...input, streakShown: true }).message, /in a row/);
  }
});

test("the harder the workout, the more tired Rozi looks", () => {
  assert.deepEqual([1, 3, 5, 7, 10].map(effortMood), ["energy-5", "energy-4", "energy-3", "energy-2", "energy-1"]);
});

test("the pictures kept for offline use exist and are the current ones", () => {
  const paths = [...readFileSync("public/sw.js", "utf8").matchAll(/"(\/(?:rozi|icons)\/[^"]+\.webp)"/g)].map((match) => match[1]);
  assert.ok(paths.length > 20);
  for (const path of paths) {
    assert.ok(existsSync(`public${path}`), path);
    const mood = path.match(/^\/rozi\/(?:v2\/)?([^/]+)\.webp$/)?.[1];
    if (mood) assert.equal(path, roziPicture(mood), "an old drawing is on the offline list");
  }
});
