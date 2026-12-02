import assert from "node:assert/strict";
import test from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CheckEvent } from "./checked.ts";
import { askRoziAi } from "./client.ts";
import type { RoziChatResult } from "./handler.ts";
import { LIVE_TYPE, readLiveReply, roziChatResponse } from "./stream.ts";

const ok: RoziChatResult = { status: 200, body: { ok: true, text: "3 in a row! 💪", cards: [], intent: "STREAK_STATUS", model: "m", checked: ["your streak"] } as RoziChatResult["body"] };
const signal = () => new AbortController().signal;
const person = { auth: { getSession: async () => ({ data: { session: { access_token: "t" } } }) } } as unknown as SupabaseClient;

test("a real check is sent before the answer is ready, then the answer", async () => {
  let finish: (result: RoziChatResult) => void = () => {};
  const answer = new Promise<RoziChatResult>((resolve) => { finish = resolve; });
  const response = await roziChatResponse(async (_signal, onCheck) => { onCheck?.({ label: "your streak", state: "start" }); onCheck?.({ label: "your streak", state: "done" }); return answer; }, { live: true, signal: signal() });
  assert.match(response.headers.get("content-type") ?? "", new RegExp(LIVE_TYPE));
  const seen: CheckEvent[] = [];
  const reading = readLiveReply(response.body!, (event) => { seen.push(event); if (event.state === "done") finish(ok); });
  assert.deepEqual(await reading, ok.body);
  assert.deepEqual(seen.map((event) => event.state), ["start", "done"]);
});

test("no check, a refusal, or an app that didn't ask: the normal reply with its own status", async () => {
  const refused: RoziChatResult = { status: 429, body: { ok: false, reason: "limit", message: "later", fallback: true } };
  const limited = await roziChatResponse(async () => refused, { live: true, signal: signal() });
  assert.equal(limited.status, 429);
  assert.deepEqual(await limited.json(), refused.body);
  const plain = await roziChatResponse(async (_signal, onCheck) => { assert.equal(onCheck, undefined); return ok; }, { live: false, signal: signal() });
  assert.deepEqual(await plain.json(), ok.body);
});

test("a crash after the first check still ends with a reply that falls back to the phone", async () => {
  const response = await roziChatResponse(async (_signal, onCheck) => { onCheck?.({ label: "your week", state: "start" }); await Promise.resolve(); throw new Error("secret detail"); }, { live: true, signal: signal() });
  const text = await response.text();
  assert.match(text, /"fallback":true/);
  assert.ok(!text.includes("secret detail"));
});

test("a closed connection stops the model", async () => {
  let inner: AbortSignal | undefined;
  const response = await roziChatResponse((given, onCheck) => { inner = given; onCheck?.({ label: "your week", state: "start" }); return new Promise(() => {}); }, { live: true, signal: signal() });
  await response.body!.cancel();
  assert.equal(inner?.aborted, true);
});

test("the app reads lines split anywhere, even inside an emoji, and a broken connection falls back", async () => {
  const bytes = new TextEncoder().encode(`{"check":{"label":"your streak","state":"done"}}\n${JSON.stringify({ result: ok.body })}\n`);
  const reply = (parts: Uint8Array[]) => (async () => new Response(new ReadableStream({ start(c) { parts.forEach((part) => c.enqueue(part)); c.close(); } }), { headers: { "Content-Type": LIVE_TYPE } })) as unknown as typeof fetch;
  const seen: string[] = [];
  const single = Array.from(bytes, (_, index) => bytes.slice(index, index + 1));
  assert.deepEqual(await askRoziAi(person, "streak?", reply(single), null, (event) => seen.push(event.label)), ok.body);
  assert.deepEqual(seen, ["your streak"]);
  const cut = await askRoziAi(person, "streak?", reply([bytes.slice(0, 70)]), null, () => undefined);
  assert.ok(!cut.ok && cut.fallback);
});
