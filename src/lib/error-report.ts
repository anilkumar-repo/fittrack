import { APP_VERSION } from "./app-info.ts";

/**
 * Error reports (2026-12-28). A report is built only from fixed lists and patterns, never from the error's own text:
 * a message or a web address can hold a name, an email or something typed. The server checks the same rules again.
 */
export interface ErrorReport {
  /** The page's pattern, such as "/people/[id]": never the real address. */
  page: string;
  error: string;
  /** React's own error number, 0 when there is none. */
  react: number;
  /** Up to three places in RozFit's own code: "chunks/0abc.js:1:2345". */
  code: string[];
  version: string;
  system: string;
  browser: string;
}

/** Every page of the app (a test compares this with the app folder). */
export const PAGES = ["/", "/buddies", "/chats", "/chats/[id]", "/clients", "/delete-account", "/friends", "/install", "/join/[code]", "/library", "/mobility", "/people/[id]",
  "/privacy", "/profile", "/progress", "/recovery", "/report", "/routines", "/rozi", "/settings", "/sign-in", "/streak", "/terms", "/today", "/yoga"];

const ERRORS = ["Error", "TypeError", "ReferenceError", "RangeError", "SyntaxError", "URIError", "AggregateError", "SecurityError", "QuotaExceededError", "NotAllowedError",
  "InvalidStateError", "NotFoundError", "NotSupportedError", "DataCloneError", "HierarchyRequestError", "ChunkLoadError"];
const SYSTEMS = /^(Android|iOS|Mac|Windows|Linux|other)( \d{1,3})?$/;
const BROWSERS = /^(Chrome|Safari|Firefox|Edge|Samsung Internet|other)( \d{1,3})?$/;
const PLACE = /^chunks\/[\w.~-]{1,80}\.js:\d{1,7}:\d{1,7}$/;

export function pageOf(path: string): string {
  const parts = path.split(/[?#]/)[0].split("/").filter(Boolean);
  return PAGES.find((page) => {
    const wanted = page.split("/").filter(Boolean);
    return wanted.length === parts.length && wanted.every((part, index) => part.startsWith("[") || part === parts[index]);
  }) ?? "other";
}

export function deviceOf(agent: string): { system: string; browser: string } {
  const named = (name: string, pattern: RegExp) => { const found = agent.match(pattern); return found ? `${name}${found[1] ? ` ${found[1]}` : ""}` : null; };
  return {
    system: named("Android", /Android(?: (\d{1,3}))?/) ?? named("iOS", /(?:iPhone|iPad|iPod).*? OS (\d{1,3})/) ?? named("Mac", /Macintosh/) ?? named("Windows", /Windows/) ?? named("Linux", /Linux/) ?? "other",
    browser: named("Samsung Internet", /SamsungBrowser\/(\d{1,3})/) ?? named("Edge", /Edg\w*\/(\d{1,3})/) ?? named("Firefox", /(?:Firefox|FxiOS)\/(\d{1,3})/)
      ?? named("Chrome", /(?:Chrome|CriOS)\/(\d{1,3})/) ?? named("Safari", /Version\/(\d{1,3}).*Safari/) ?? "other",
  };
}

/** Not a fault in the app: no internet, something cancelled, an old version's files after an update, a browser quirk. */
const NOISE = /abort|failed to fetch|load failed|networkerror|network (request|connection)|ResizeObserver|ChunkLoadError|Loading (CSS )?chunk|dynamically imported module|Importing a module script failed|\bScript error\b/i;

export function buildReport(error: unknown, path: string, agent: string): ErrorReport | null {
  const { name = "", message = "", stack = "" } = (error && typeof error === "object" ? error : {}) as Partial<Record<"name" | "message" | "stack", unknown>>;
  if (NOISE.test(`${name} ${message}`)) return null;
  // Vercel serves the files from /_next/static/immutable/chunks, a local build from /_next/static/chunks.
  const code = [...String(stack).matchAll(/\/_next\/static\/(?:immutable\/)?(chunks\/[\w.~-]+\.js)(?:\?[^\s:)]*)?:(\d+):(\d+)/g)].map(([, file, line, column]) => `${file}:${line}:${column}`);
  return cleanReport({ page: pageOf(path), error: name, react: Number(String(message).match(/^Minified React error #(\d{1,4});/)?.[1] ?? 0), code, version: APP_VERSION, ...deviceOf(agent) });
}

/** Keeps only values from the lists and patterns above; anything else becomes "other" or is left out. */
export function cleanReport(raw: unknown): ErrorReport | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const text = (item: unknown, ok: (item: string) => boolean, instead: string) => (typeof item === "string" && ok(item) ? item : instead);
  return {
    page: text(value.page, (item) => PAGES.includes(item), "other"),
    error: text(value.error, (item) => ERRORS.includes(item), "other"),
    react: typeof value.react === "number" && Number.isInteger(value.react) && value.react > 0 && value.react < 10_000 ? value.react : 0,
    code: Array.isArray(value.code) ? value.code.filter((item): item is string => typeof item === "string" && PLACE.test(item)).slice(0, 3) : [],
    version: text(value.version, (item) => /^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(item), "other"),
    system: text(value.system, (item) => SYSTEMS.test(item), "other"),
    browser: text(value.browser, (item) => BROWSERS.test(item), "other"),
  };
}

const MAX_PER_VISIT = 5;
const sent = new Set<string>();

/** Sends one report, at most once per error and five per visit. Never throws, never waits. `caught`: an error page showed it. */
export function reportError(error: unknown, caught = false): void {
  try {
    if (process.env.NODE_ENV !== "production" || typeof window === "undefined" || navigator.onLine === false) return;
    const report = buildReport(error, window.location.pathname, navigator.userAgent);
    // Without a place in our own code it comes from a browser extension or another site, unless an error page showed it.
    if (!report || (!caught && !report.code.length)) return;
    const body = JSON.stringify(report);
    if (sent.has(body) || sent.size >= MAX_PER_VISIT) return;
    sent.add(body);
    void fetch("/api/errors", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true, credentials: "omit" }).catch(() => undefined);
  } catch { /* a report must never cause a second error */ }
}
