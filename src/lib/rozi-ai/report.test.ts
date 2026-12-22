import assert from "node:assert/strict";
import test from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { reportAnswer } from "./report.ts";

const REPORT = { question: "Q", answer: "A", reason: "unsafe" as const, note: "" };
const db = (reply: { data?: unknown; error?: { code?: string; message?: string } }) => ({ rpc: async () => ({ data: reply.data ?? null, error: reply.error ?? null }) }) as unknown as SupabaseClient;

test("a report counts as sent only when the database saved it", async () => {
  assert.equal(await reportAnswer(db({ data: true }), REPORT), null);
  assert.match(await reportAnswer(db({}), REPORT) ?? "", /didn’t send/);
  assert.match(await reportAnswer(db({ error: { code: "PGRST202" } }), REPORT) ?? "", /isn’t available yet/);
  assert.match(await reportAnswer(db({ error: { code: "42501", message: "internal detail" } }), REPORT) ?? "", /didn’t send/);
  assert.equal(await reportAnswer(db({ error: { code: "54000", message: "Too many today." } }), REPORT), "Too many today.");
});
