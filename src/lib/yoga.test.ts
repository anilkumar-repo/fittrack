import assert from "node:assert/strict";
import test from "node:test";
import { YOGA_FLOWS, YOGA_POSES, flowMinutes, safeFlow, yogaPose } from "./yoga.ts";

test("43 poses with unique ids and every flow step uses a real pose", () => {
  assert.equal(YOGA_POSES.length, 43);
  assert.equal(new Set(YOGA_POSES.map((pose) => pose.id)).size, 43);
  assert.equal(YOGA_FLOWS.length, 5);
  for (const flow of YOGA_FLOWS) for (const step of flow.steps) assert.ok(yogaPose(step.pose), `${flow.id}: ${step.pose}`);
});

test("every pose is fully filled in", () => {
  for (const pose of YOGA_POSES) {
    assert.ok(pose.name, pose.id);
    assert.ok(pose.how.length >= 2 && pose.how.length <= 4, `${pose.id} how`);
    assert.ok(pose.feel && pose.breath && pose.easier, pose.id);
    assert.ok(pose.holdSeconds > 0, pose.id);
    if (pose.avoid.length > 0) assert.ok(pose.avoidNote, `${pose.id} avoidNote`);
  }
});

test("one-sided poses appear as a left/right pair, other poses never have a side", () => {
  for (const flow of YOGA_FLOWS) {
    const count = new Map<string, { left: number; right: number }>();
    for (const step of flow.steps) {
      const pose = yogaPose(step.pose)!;
      if (!pose.sides) { assert.equal(step.side, undefined, `${flow.id}: ${pose.id}`); continue; }
      assert.ok(step.side, `${flow.id}: ${pose.id} needs a side`);
      const c = count.get(pose.id) ?? { left: 0, right: 0 };
      c[step.side]++;
      count.set(pose.id, c);
    }
    for (const [id, c] of count) assert.equal(c.left, c.right, `${flow.id}: ${id}`);
  }
});

test("flows last about as long as promised", () => {
  const target: Record<string, number> = { "morning-wake-up": 10, "desk-reset": 5, "legs-hips-recovery": 15, "beginner-full-body": 20, "calm-before-bed": 10 };
  for (const flow of YOGA_FLOWS) assert.ok(Math.abs(flowMinutes(flow) - target[flow.id]) <= 1, `${flow.id}: ${flowMinutes(flow)}`);
});

test("desk reset needs no floor", () => {
  const desk = YOGA_FLOWS.find((flow) => flow.id === "desk-reset")!;
  for (const step of desk.steps) assert.equal(yogaPose(step.pose)!.group, "standing", step.pose);
});

test("safeFlow drops pregnancy-unsafe poses only when asked", () => {
  for (const flow of YOGA_FLOWS) {
    assert.equal(safeFlow(flow, false).steps.length, flow.steps.length);
    const safe = safeFlow(flow, true);
    assert.deepEqual(safe.steps, flow.steps.filter((step) => !yogaPose(step.pose)!.avoid.includes("pregnancy")));
  }
});

test("a finished yoga flow keeps the streak going and isn't a missed day", async () => {
  const { buildStreakTimeline } = await import("./streak.ts");
  const { unexplainedMissedDays } = await import("./missed-days.ts");
  const profile = { trainingDays: [0, 1, 2, 3, 4, 5, 6], trainingStartDate: "2026-11-20" };
  const without = buildStreakTimeline(profile, [], "2026-11-23");
  const withYoga = buildStreakTimeline(profile, [], "2026-11-23", ["2026-11-21", "2026-11-22", "2026-11-23"]);
  assert.equal(without.current, 0);
  assert.equal(withYoga.current, 3);
  assert.ok(!unexplainedMissedDays(profile, [], "2026-11-23", ["2026-11-21", "2026-11-22"]).includes("2026-11-21"));
  assert.ok(unexplainedMissedDays(profile, [], "2026-11-23", ["2026-11-22"]).includes("2026-11-21"));
});

test("Rozi's yoga suggestion: pain means breathing only, then soreness, evening, stress, sitting, mornings", async () => {
  const { yogaSuggestion, isLegDay } = await import("./yoga.ts");
  const base = { hour: 15, restDay: false };
  assert.deepEqual(yogaSuggestion({ ...base, pain: true, soreness: 5 }), { kind: "breath", patternId: "box", reason: yogaSuggestion({ ...base, pain: true })!.reason });
  assert.equal(yogaSuggestion({ ...base, doneToday: true }), null);
  assert.equal((yogaSuggestion({ ...base, hour: 21 }) as { flowId: string }).flowId, "calm-before-bed");
  assert.equal(yogaSuggestion({ ...base, hour: 21, stressed: true })!.kind, "breath");
  assert.equal((yogaSuggestion({ ...base, legDayYesterday: true }) as { flowId: string }).flowId, "legs-hips-recovery");
  assert.equal((yogaSuggestion({ ...base, soreness: 4 }) as { flowId: string }).flowId, "legs-hips-recovery");
  assert.equal(yogaSuggestion({ ...base, stressed: true })!.kind, "breath");
  assert.equal((yogaSuggestion({ ...base, seatedDay: true }) as { flowId: string }).flowId, "desk-reset");
  assert.equal((yogaSuggestion({ ...base, hour: 7 }) as { flowId: string }).flowId, "morning-wake-up");
  assert.equal((yogaSuggestion({ ...base, restDay: true }) as { flowId: string }).flowId, "beginner-full-body");
  assert.equal(yogaSuggestion(base), null);
  assert.ok(isLegDay("Legs B") && isLegDay("Lower A") && !isLegDay("Push A") && !isLegDay(undefined));
  // Every suggested flow exists.
  for (const hour of [7, 13, 21]) for (const restDay of [true, false]) {
    const pick = yogaSuggestion({ hour, restDay, legDayYesterday: hour === 13 });
    if (pick?.kind === "flow") assert.ok(YOGA_FLOWS.some((flow) => flow.id === pick.flowId));
  }
});

test("Rozi's custom flows: sensible, safe and close to the minutes asked for", async () => {
  const { buildYogaFlow, FLOW_FOCUSES, decodeFlowSteps, encodeFlowSteps, cleanFlowTitle } = await import("./yoga.ts");
  for (const focus of FLOW_FOCUSES) for (const minutes of [5, 12, 20, 30]) {
    const flow = buildYogaFlow({ focus, minutes, beginner: true });
    const got = flowMinutes(flow);
    assert.ok(Math.abs(got - minutes) <= Math.max(3, minutes * 0.3), `${focus} ${minutes} → ${got}`);
    assert.equal(flow.steps.at(-1)!.pose, "corpse-pose");
    assert.ok(flow.steps.length <= 40);
    for (const step of flow.steps) {
      const pose = yogaPose(step.pose)!;
      assert.ok(pose && pose.level === "beginner", `${step.pose} is beginner`);
      assert.equal(Boolean(step.side), pose.sides);
      assert.ok(step.seconds >= 10 && step.seconds <= 120);
    }
    assert.deepEqual(decodeFlowSteps(encodeFlowSteps(flow.steps)), flow.steps);
  }
  const pregnant = buildYogaFlow({ focus: "back", minutes: 15, pregnant: true });
  assert.ok(pregnant.steps.every((step) => !yogaPose(step.pose)!.avoid.includes("pregnancy")));
  // Links are untrusted: unknown poses, bad sides or holds, and too many steps are rejected.
  assert.equal(decodeFlowSteps("not-a-pose.30"), null);
  assert.equal(decodeFlowSteps("tree-pose.30"), null, "one-sided pose without a side");
  assert.equal(decodeFlowSteps("mountain-pose.l.30"), null, "side on a two-sided pose");
  assert.equal(decodeFlowSteps("mountain-pose.5"), null);
  assert.equal(decodeFlowSteps("mountain-pose.999"), null);
  assert.equal(decodeFlowSteps(Array(41).fill("mountain-pose.30").join(",")), null);
  assert.equal(decodeFlowSteps("<script>.30"), null);
  assert.equal(cleanFlowTitle("<b>Hips</b> & back!!"), "bHipsb & back");
  assert.equal(cleanFlowTitle(""), "My flow");
});

test("Phase 3: the 30-day challenge is beginner-only, 5 → 15 minutes, one day at a time", async () => {
  const { CHALLENGE_DAYS, challengeFlow, challengeProgress, yogaFlow } = await import("./yoga.ts");
  assert.equal(challengeFlow(0), undefined);
  assert.equal(challengeFlow(31), undefined);
  for (let day = 1; day <= CHALLENGE_DAYS; day += 1) {
    const flow = challengeFlow(day);
    assert.ok(flow, `day ${day}`);
    assert.equal(flow.id, `challenge-${day}`);
    assert.equal(yogaFlow(flow.id)?.title, flow.title);
    for (const step of flow.steps) assert.equal(yogaPose(step.pose)?.level, "beginner", `day ${day}: ${step.pose}`);
    const minutes = flowMinutes(flow);
    assert.ok(minutes >= 4 && minutes <= 17, `day ${day}: ${minutes} min`);
  }
  assert.ok(flowMinutes(challengeFlow(30)!) > flowMinutes(challengeFlow(1)!));

  const entry = (day: number, date: string) => ({ date, flowId: `challenge-${day}`, minutes: 5 });
  assert.deepEqual(challengeProgress([], "2026-12-01"), { done: 0, next: 1, unlocked: true, finished: false });
  // Day 1 today: day 2 waits until tomorrow.
  assert.deepEqual(challengeProgress([entry(1, "2026-12-01")], "2026-12-01"), { done: 1, next: 2, unlocked: false, finished: false });
  assert.equal(challengeProgress([entry(1, "2026-12-01")], "2026-12-02").unlocked, true);
  // A gap stops the count: day 3 without day 2 doesn't count.
  assert.equal(challengeProgress([entry(1, "2026-12-01"), entry(3, "2026-12-03")], "2026-12-04").done, 1);
  const all = Array.from({ length: 30 }, (_, index) => entry(index + 1, `2026-12-${String(index + 1).padStart(2, "0")}`));
  assert.deepEqual(challengeProgress(all, "2026-12-31"), { done: 30, next: null, unlocked: true, finished: true });
});

test("Phase 3: yoga log merge, stats and badges", async () => {
  const { mergeYogaLogs, yogaStats } = await import("./yoga.ts");
  const { yogaAchievements } = await import("./achievements.ts");
  const phone = [{ date: "2026-11-30", flowId: "morning-wake-up", minutes: 6 }];
  const account = [{ date: "2026-11-30", flowId: "morning-wake-up", minutes: 6 }, { date: "2026-11-29", flowId: "calm-before-bed", minutes: 10 }];
  const log = mergeYogaLogs(phone, account);
  assert.equal(log.length, 2, "the same flow on the phone and in the account counts once");
  // Two flows done on the phone the same day, one reached the account: both count.
  assert.equal(mergeYogaLogs([...phone, ...phone], phone).length, 2);

  const stats = yogaStats(log, "2026-11-30");
  assert.equal(stats.flows, 2);
  assert.equal(stats.totalMinutes, 16);
  assert.equal(stats.weeks.length, 8);
  assert.equal(stats.weeks.reduce((sum, week) => sum + week.minutes, 0), 16);
  assert.ok(stats.favourite);

  const week = Array.from({ length: 7 }, (_, index) => ({ date: `2026-11-${String(10 + index).padStart(2, "0")}`, minutes: 15 }));
  const badges = Object.fromEntries(yogaAchievements(week, 3).map((item) => [item.id, item]));
  assert.equal(badges["first-flow"].earned, true);
  assert.equal(badges["yoga-week"].earned, true);
  assert.equal(badges["yoga-100"].earned, true);
  assert.equal(badges["yoga-challenge"].earned, false);
  assert.equal(badges["yoga-challenge"].current, 3);
  assert.equal(yogaAchievements(week.slice(0, 6), 0).find((item) => item.id === "yoga-week")?.earned, false);
});

test("Phase 3: buddies get the same flow on a day, and yoga posts read back safely", async () => {
  const { buddyFlow } = await import("./yoga.ts");
  const { toPost } = await import("./feed-repository.ts");
  assert.equal(buddyFlow("group-a", "2026-12-01").id, buddyFlow("group-a", "2026-12-01").id, "every buddy's phone picks the same flow");
  const week = new Set(Array.from({ length: 14 }, (_, day) => buddyFlow("group-a", `2026-12-${String(day + 1).padStart(2, "0")}`).id));
  assert.ok(week.size >= 3, "it changes from day to day");
  for (const id of week) assert.ok(YOGA_FLOWS.some((flow) => flow.id === id));

  const base = { id: "p1", author_id: "u1", author: "Asha", date: "2026-12-01", caption: "", at: "", likes: 0, liked: false, comment_count: 0, comments: [] };
  const yoga = toPost({ ...base, card: { kind: "yoga", title: "Calm before bed", flow_id: "calm-before-bed", minutes: 10, exercises: [] } });
  assert.deepEqual(yoga.yoga, { title: "Calm before bed", minutes: 10, flowId: "calm-before-bed" });
  assert.equal(yoga.card, null, "a yoga post never shows an empty workout card");
  const workout = toPost({ ...base, card: { title: "Push A", exercises: [{ name: "Bench", sets: 3, reps: "8" }] } });
  assert.equal(workout.yoga, null);
  assert.equal(workout.card?.title, "Push A");
});

test("Phase 3: the monthly flexibility check-in asks every 28 days and keeps one answer a day", async () => {
  const { checkinDue, nextCheckin, mergeFlex, reachChange, isReach } = await import("./flexibility.ts");
  assert.equal(checkinDue([], "2026-12-01"), true, "asks when there's no answer yet");
  const first = [{ date: "2026-12-01", reach: 2 as const }];
  assert.equal(checkinDue(first, "2026-12-28"), false);
  assert.equal(nextCheckin(first, "2026-12-28"), "2026-12-29");
  assert.equal(checkinDue(first, "2026-12-29"), true);
  assert.equal(nextCheckin(first, "2026-12-29"), null);
  const merged = mergeFlex(first, [{ date: "2026-12-01", reach: 3 }, { date: "2026-12-29", reach: 4 }]);
  assert.deepEqual(merged.map((entry) => `${entry.date}:${entry.reach}`), ["2026-12-01:3", "2026-12-29:4"], "the newest answer that day wins");
  assert.equal(reachChange(merged), 1);
  assert.equal(mergeFlex([{ date: "2026-12-02", reach: 9 as never }, { date: "bad", reach: 3 }]).length, 0, "bad values are dropped");
  assert.equal(isReach(0), false);
  assert.equal(isReach(5), true);
});

test("Sign-in sync: only what the account is missing, nothing invalid, never someone else's", async () => {
  const { cleanYogaEntries, missingFromAccount, deviceYogaFor } = await import("./yoga.ts");
  const { missingFlex } = await import("./flexibility.ts");
  const flow = (date: string, flowId = "hip-opener", minutes = 12) => ({ date, flowId, minutes });
  // Two on the phone, one already in the account: one goes up.
  assert.deepEqual(missingFromAccount([flow("2026-11-20"), flow("2026-11-20")], [flow("2026-11-20")]), [flow("2026-11-20")]);
  assert.deepEqual(missingFromAccount([flow("2026-11-20")], [flow("2026-11-20"), flow("2026-11-20")]), []);
  assert.equal(cleanYogaEntries([flow("2026-11-20", "Bad Id!"), flow("bad"), flow("2026-11-20", "ok", 0), flow("2026-11-20", "ok", 999), flow("2026-11-20")]).length, 1);
  assert.equal(deviceYogaFor("me", null), true, "no owner yet: it's pre-sign-in yoga");
  assert.equal(deviceYogaFor("me", "me"), true);
  assert.equal(deviceYogaFor("me", "someone-else"), false);
  assert.deepEqual(missingFlex([{ date: "2026-11-01", reach: 2 }, { date: "2026-11-29", reach: 3 }], ["2026-11-01"]), [{ date: "2026-11-29", reach: 3 }], "an answer already in the account wins");
});

test("Sign-in sync against a fake account: uploads the gap, reports offline, skips another owner", async () => {
  const store = new Map<string, string>();
  (globalThis as { window?: unknown }).window = { localStorage: {
    getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => void store.set(key, value), removeItem: (key: string) => void store.delete(key),
  } };
  const { syncYogaToAccount } = await import("./yoga-sync.ts");
  const fake = (opts: { yoga: Array<{ done_on: string; flow_id: string; minutes: number }>; flex: string[]; offline?: boolean }) => {
    const sent: Record<string, unknown[]> = { yoga_sessions: [], flexibility_checkins: [] };
    const client = { from: (table: string) => ({
      select: () => ({ in: async () => opts.offline ? { data: null, error: { code: "08006", message: "offline" } }
        : { data: table === "yoga_sessions" ? opts.yoga : opts.flex.map((checked_on) => ({ checked_on })), error: null } }),
      insert: async (rows: unknown[]) => { sent[table].push(...rows); return { error: null }; },
      upsert: async (rows: unknown[]) => { sent[table].push(...rows); return { error: null }; },
    }) };
    return { client: client as never, sent };
  };
  const reset = () => {
    store.clear();
    store.set("rozfit-yoga-done", JSON.stringify({ "2026-11-20": [{ flowId: "hip-opener", minutes: 12 }, { flowId: "hip-opener", minutes: 12 }], "2026-11-21": [{ flowId: "Bad Id!", minutes: 5 }] }));
    store.set("rozfit-flex", JSON.stringify([{ date: "2026-11-01", reach: 2 }, { date: "2026-11-29", reach: 3 }]));
  };

  reset();
  const one = fake({ yoga: [{ done_on: "2026-11-20", flow_id: "hip-opener", minutes: 12 }], flex: ["2026-11-01"] });
  assert.equal(await syncYogaToAccount(one.client, "me"), true);
  assert.equal(one.sent.yoga_sessions.length, 1, "only the copy the account lacks; the bad row is never sent");
  assert.deepEqual(one.sent.flexibility_checkins, [{ user_id: "me", checked_on: "2026-11-29", reach: 3 }]);
  assert.equal(store.get("rozfit-yoga-owner"), "me");
  assert.equal(store.has("rozfit-flex"), false, "answers leave the phone once they're in the account");
  assert.ok(JSON.parse(store.get("rozfit-yoga-done") ?? "{}")["2026-11-20"].every((item: { synced?: boolean }) => item.synced), "flows are marked confirmed");
  const again = fake({ yoga: [], flex: [] });
  assert.equal(await syncYogaToAccount(again.client, "me"), true);
  assert.equal(again.sent.yoga_sessions.length, 0, "even if the account later loses them, confirmed flows aren't re-sent");

  reset();
  assert.equal(await syncYogaToAccount(fake({ yoga: [], flex: [], offline: true }).client, "me"), false, "offline: the phone keeps its copy");

  reset();
  store.set("rozfit-yoga-owner", "someone-else");
  const other = fake({ yoga: [], flex: [] });
  assert.equal(await syncYogaToAccount(other.client, "me"), false);
  assert.equal(other.sent.yoga_sessions.length + other.sent.flexibility_checkins.length, 0, "another account's yoga is never uploaded");
  delete (globalThis as { window?: unknown }).window;
});

test("Sign-in sync: confirmed flows never come back, and impossible dates are dropped", async () => {
  const { missingFromAccount, cleanYogaEntries, isRealDate } = await import("./yoga.ts");
  const flow = (synced?: boolean) => ({ date: "2026-11-20", flowId: "hip-opener", minutes: 12, ...(synced ? { synced: true } : {}) });
  assert.deepEqual(missingFromAccount([flow(true)], []), [], "deleted from the account on another phone: not uploaded again");
  assert.deepEqual(missingFromAccount([flow(true), flow()], [flow()]), [flow()], "the confirmed copy accounts for the account's row; the new one goes up");
  assert.equal(isRealDate("2026-02-30"), false);
  assert.equal(isRealDate("2026-02-28"), true);
  assert.equal(cleanYogaEntries([{ date: "2026-02-30", flowId: "hip-opener", minutes: 5 }]).length, 0);
});

test("Phase 4: voice cues say the pose, the side, how to do it, switching sides and the last pose", async () => {
  const { cueText } = await import("./yoga.ts");
  const lunge = { pose: "low-lunge", seconds: 30, side: "left" as const };
  const first = cueText({ step: lunge, last: false, easier: false });
  assert.match(first, /^Low lunge, left side\. \S/);
  const second = cueText({ step: { ...lunge, side: "right" }, previous: lunge, last: false, easier: false });
  assert.match(second, /^Switch sides\. Low lunge, right side\./);
  assert.equal(cueText({ step: { pose: "low-lunge", seconds: 30 }, previous: { pose: "low-lunge", seconds: 30 }, last: false, easier: false }).startsWith("Switch"), false);
  assert.ok(cueText({ step: lunge, last: false, easier: true }).endsWith(yogaPose("low-lunge")!.easier));
  assert.match(cueText({ step: { pose: "corpse-pose", seconds: 120 }, last: true, easier: false }), /^Last pose\. Corpse pose\./);
  assert.equal(cueText({ step: { pose: "not-a-pose", seconds: 30 }, last: false, easier: false }), "");
});

test("Phase 4: the new arm balances and wheel are library-only, and loops are complete for both people", async () => {
  const { CHALLENGE_DAYS, challengeFlow, buildYogaFlow, FLOW_FOCUSES } = await import("./yoga.ts");
  const { YOGA_FRAMES } = await import("./yoga-frames.ts");
  const fs = await import("node:fs");
  const fresh = ["crow-pose", "side-crow", "wheel-pose"];
  for (const id of fresh) {
    const pose = yogaPose(id);
    assert.ok(pose, id);
    assert.equal(pose.level, "intermediate");
    assert.ok(pose.avoid.includes("pregnancy"));
    for (const who of ["f", "m"]) assert.ok(fs.existsSync(`public/yoga/v1/${id}-${who}.webp`), `${id}-${who} picture`);
  }
  const used = new Set<string>();
  for (const flow of YOGA_FLOWS) for (const step of flow.steps) used.add(step.pose);
  for (let day = 1; day <= CHALLENGE_DAYS; day += 1) for (const step of challengeFlow(day)!.steps) used.add(step.pose);
  for (const focus of FLOW_FOCUSES) for (const minutes of [5, 15, 40]) for (const step of buildYogaFlow({ focus, minutes }).steps) used.add(step.pose);
  for (const id of fresh) assert.equal(used.has(id), false, `${id} must not be in any flow`);
  for (const [id, count] of Object.entries(YOGA_FRAMES)) {
    assert.ok(yogaPose(id), `${id} is a real pose`);
    for (const who of ["f", "m"]) for (let n = 1; n <= count; n += 1) assert.ok(fs.existsSync(`public/yoga/frames/v1/${id}-${who}-${n}.webp`), `${id}-${who}-${n}`);
  }
});

test("Yoga videos: a YouTube search by name unless a checked video is pinned", async () => {
  const { poseVideo, YOGA_VIDEOS } = await import("./yoga.ts");
  const tree = yogaPose("tree-pose")!;
  const search = poseVideo(tree);
  assert.equal(search.curated, false);
  assert.equal(search.embedUrl, null);
  assert.ok(search.url.startsWith("https://www.youtube.com/results?search_query="));
  assert.match(decodeURIComponent(search.url), /Tree pose Vrikshasana yoga pose tutorial for beginners/);
  assert.doesNotMatch(decodeURIComponent(poseVideo(yogaPose("crow-pose")!).url), /beginners/);
  YOGA_VIDEOS["tree-pose"] = "https://youtu.be/abcdefghijk";
  const pinned = poseVideo(tree);
  assert.equal(pinned.curated, true);
  assert.equal(pinned.embedUrl, "https://www.youtube-nocookie.com/embed/abcdefghijk?rel=0&modestbranding=1&playsinline=1");
  delete YOGA_VIDEOS["tree-pose"];
});
