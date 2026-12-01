import type { SupabaseClient } from "@supabase/supabase-js";
import { FLEX_KEY, missingFlex, readLocalFlex } from "./flexibility";
import { cleanYogaEntries, deviceYogaFor, localYogaLog, markAllYogaSynced, missingFromAccount, setYogaOwner } from "./yoga";

/**
 * Moves this phone's yoga into the account (2026-11-30): finished flows and "touch your toes?" answers made before
 * signing in, or that didn't reach the account at the time. Runs at sign-in and again at sign-out; sign-out clears
 * the phone's copy only when this returns true.
 *
 * Returns true when the account now has everything from this phone. Rows the database refuses for good (a check or
 * format error) count as handled, so one bad row can't keep the copy forever; only connection or server errors
 * return false. Returns false without doing anything when this phone's yoga belongs to another account.
 */
export async function syncYogaToAccount(client: SupabaseClient, userId: string): Promise<boolean> {
  if (!deviceYogaFor(userId)) return false;
  // Read the phone first: a flow finished while this runs is saved directly and isn't in this snapshot.
  const flows = cleanYogaEntries(localYogaLog());
  const answers = readLocalFlex();
  setYogaOwner(userId);
  let ok = true;

  const flowDates = [...new Set(flows.filter((item) => !item.synced).map((item) => item.date))];
  if (flowDates.length) {
    const { data, error } = await client.from("yoga_sessions").select("done_on, flow_id, minutes").in("done_on", flowDates);
    if (error) ok = false;
    else {
      const account = (data ?? []).map((row) => ({ date: String(row.done_on), flowId: String(row.flow_id), minutes: Number(row.minutes) }));
      const missing = missingFromAccount(flows, account);
      if (missing.length) {
        const { error: insertError } = await client.from("yoga_sessions").insert(missing.map((item) => ({ user_id: userId, done_on: item.date, flow_id: item.flowId, minutes: item.minutes })));
        if (insertError && !refusedForGood(insertError.code)) ok = false;
      }
    }
  }

  const answerDates = answers.map((entry) => entry.date);
  if (answerDates.length) {
    const { data, error } = await client.from("flexibility_checkins").select("checked_on").in("checked_on", answerDates);
    if (error) ok = false;
    else {
      const missing = missingFlex(answers, (data ?? []).map((row) => String(row.checked_on)));
      if (missing.length) {
        const { error: upsertError } = await client.from("flexibility_checkins")
          .upsert(missing.map((entry) => ({ user_id: userId, checked_on: entry.date, reach: entry.reach })), { onConflict: "user_id,checked_on", ignoreDuplicates: true });
        if (upsertError && !refusedForGood(upsertError.code)) ok = false;
      }
    }
  }
  if (ok) {
    // Everything is in the account now: flows are marked confirmed (never sent again), answers leave the phone
    // (signed in, the card reads them from the account).
    markAllYogaSynced();
    try { window.localStorage.removeItem(FLEX_KEY); } catch { /* best effort */ }
  }
  return ok;
}

/** Postgres classes 22 (bad data) and 23 (constraint): retrying won't help, so the row counts as handled. */
function refusedForGood(code: string | undefined): boolean {
  return Boolean(code && (code.startsWith("22") || code.startsWith("23")));
}
