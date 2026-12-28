import { cleanReport } from "@/lib/error-report";
import { roziServiceClient } from "@/lib/rozi-ai/service-client";

export const dynamic = "force-dynamic";

const MAX_BYTES = 2_000;
const done = () => new Response(null, { status: 204 });

/**
 * A phone reports that the app broke (2026-12-28). Works signed out and stores no person, address or cookie: only the
 * fixed fields of `cleanReport`. The database counts the same error once a day and has a daily limit, because anyone
 * can call this. The answer is always the same, so a phone never waits or tries again.
 */
export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if ((site && site !== "same-origin") || Number(request.headers.get("content-length") ?? 0) > MAX_BYTES) return done();
  const text = await request.text().catch(() => "");
  if (!text || text.length > MAX_BYTES) return done();
  let report;
  try { report = cleanReport(JSON.parse(text)); } catch { return done(); }
  if (!report) return done();
  const db = roziServiceClient();
  const { error } = db ? await db.rpc("app_log_error", {
    p_page: report.page, p_error: report.error, p_react: report.react, p_code: report.code.join(" "), p_version: report.version, p_system: report.system, p_browser: report.browser,
  }) : { error: { message: "no database" } };
  // The database can't be reached: the cleaned report still reaches the server's own log.
  if (error) console.error("[app-error]", JSON.stringify(report));
  return done();
}
