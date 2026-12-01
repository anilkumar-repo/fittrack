import type { SupabaseClient } from "@supabase/supabase-js";
import { isReach, type FlexEntry } from "./flexibility";

/**
 * "Touch your toes?" answers in the account (table flexibility_checkins, migration 20261130150000). Row security lets
 * a person read, add and change only their own answers.
 */
export async function loadFlexibility(client: SupabaseClient): Promise<FlexEntry[]> {
  const { data, error } = await client.from("flexibility_checkins").select("checked_on, reach").order("checked_on").limit(120);
  if (error) return [];
  return (data ?? []).filter((row) => isReach(row.reach)).map((row) => ({ date: String(row.checked_on), reach: row.reach }));
}

/** One answer per day: answering again the same day replaces it. */
export async function saveFlexibility(client: SupabaseClient, userId: string, entry: FlexEntry): Promise<void> {
  const { error } = await client.from("flexibility_checkins").upsert({ user_id: userId, checked_on: entry.date, reach: entry.reach }, { onConflict: "user_id,checked_on" });
  if (error) throw new Error(error.message);
}
