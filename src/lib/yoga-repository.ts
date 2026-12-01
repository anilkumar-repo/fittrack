import type { SupabaseClient } from "@supabase/supabase-js";
import type { YogaEntry } from "./yoga";

/**
 * Finished yoga flows in the account (table yoga_sessions, migration 20261126120000). Row security lets a person read,
 * add and remove only their own rows; user_id is filled in by the database from the sign-in.
 */
export async function saveYogaSession(client: SupabaseClient, row: { flowId: string; minutes: number; date: string }): Promise<void> {
  const { error } = await client.from("yoga_sessions").insert({ flow_id: row.flowId, minutes: Math.max(1, Math.min(180, Math.round(row.minutes))), done_on: row.date });
  if (error) throw new Error(error.message);
}

/** Every finished flow since `since` (date, flow, minutes), oldest first. */
export async function loadYogaLog(client: SupabaseClient, since: string): Promise<YogaEntry[]> {
  const { data, error } = await client.from("yoga_sessions").select("done_on, flow_id, minutes").gte("done_on", since).order("done_on").limit(2000);
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({ date: String(row.done_on), flowId: String(row.flow_id), minutes: Number(row.minutes) || 0 }));
}
