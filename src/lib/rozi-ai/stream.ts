// ---------- Live "Checking …" lines: one JSON object per line (NDJSON) ----------
//
//   {"check":{"label":"your streak","state":"start" | "done" | "failed"}}   zero or more
//   {"result":{…}}                                                          last: the same body a normal reply has
//
// Checks carry only a label, never the person's data or words.

import type { CheckEvent } from "./checked.ts";
import type { RoziChatBody, RoziChatResult } from "./handler.ts";

export const LIVE_TYPE = "application/x-ndjson";

/**
 * Runs a question. If the app asked for live lines AND a check happens, the reply is streamed; otherwise (refused, limit
 * reached, no check needed, older app) it is the normal JSON reply with its own status.
 */
export async function roziChatResponse(run: (signal: AbortSignal, onCheck?: (event: CheckEvent) => void) => Promise<RoziChatResult>, request: { live: boolean; signal: AbortSignal }): Promise<Response> {
  const headers = { "Cache-Control": "no-store, no-transform" };
  if (!request.live) {
    const result = await run(request.signal);
    return Response.json(result.body, { status: result.status, headers });
  }
  const left = new AbortController();
  const waiting: CheckEvent[] = [];
  let emit = (event: CheckEvent) => { waiting.push(event); };
  let firstCheck = () => {};
  const checked = new Promise<null>((resolve) => { firstCheck = () => resolve(null); });
  const running = run(AbortSignal.any([request.signal, left.signal]), (event) => { emit(event); firstCheck(); });
  const early = await Promise.race([running, checked]);
  if (early) return Response.json(early.body, { status: early.status, headers });

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      // Writing after the person left throws; their answer is simply no longer needed.
      const write = (line: object) => { try { controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`)); } catch { /* closed */ } };
      emit = (event) => write({ check: event });
      waiting.forEach(emit);
      const body: RoziChatBody = await running.then((result) => result.body, () => ({ ok: false, reason: "error", message: "Rozi's AI couldn't answer that — here's what I can tell you myself.", fallback: true }));
      write({ result: body });
      try { controller.close(); } catch { /* closed */ }
    },
    // The app was closed or the connection broke: stop asking the model.
    cancel() { left.abort(); },
  });
  return new Response(stream, { headers: { ...headers, "Content-Type": `${LIVE_TYPE}; charset=utf-8`, "X-Accel-Buffering": "no" } });
}

/** Reads a streamed reply: passes each check on, and returns the final body (null if the connection broke before it). */
export async function readLiveReply(body: ReadableStream<Uint8Array>, onCheck: (event: CheckEvent) => void): Promise<unknown> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    text += done ? decoder.decode() : decoder.decode(value, { stream: true });
    const lines = text.split("\n");
    text = done ? "" : lines.pop() ?? "";
    for (const line of lines) {
      if (!line.trim()) continue;
      const item = JSON.parse(line) as { check?: CheckEvent; result?: unknown };
      if (item.result) return item.result;
      if (item.check && typeof item.check.label === "string") onCheck(item.check);
    }
    if (done) return null;
  }
}
