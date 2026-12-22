// Reporting a Rozi answer (database function from 20261222120000_rozi_answer_reports.sql).

import type { SupabaseClient } from "@supabase/supabase-js";
import { isMissingFunction } from "./history.ts";

export type RoziReportReason = "unsafe" | "inappropriate" | "wrong" | "other";

/** Sends the report. Returns what went wrong, or null only when it was really saved. */
export async function reportAnswer(client: SupabaseClient, report: { question: string; answer: string; reason: RoziReportReason; note: string }): Promise<string | null> {
  const { data, error } = await client.rpc("rozi_report_answer", { p_question: report.question, p_answer: report.answer, p_reason: report.reason, p_note: report.note });
  if (!error && data === true) return null;
  if (isMissingFunction(error)) return "Reporting isn’t available yet. Nothing was sent.";
  return error?.code === "54000" ? error.message : "That didn’t send. Please try again.";
}
