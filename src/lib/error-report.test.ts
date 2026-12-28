import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { buildReport, cleanReport, deviceOf, pageOf, PAGES } from "./error-report.ts";

const ANDROID = "Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";
function broken(message: string, stack = `TypeError: ${message}\n    at x (https://rozfit.test/_next/static/chunks/0ab-c~1.js?dpl=secret:1:2345)\n    at y (chrome-extension://abc/anil.js:1:1)`): Error {
  const error = new TypeError(message);
  error.stack = stack;
  return error;
}

test("a report never carries text from the error, the address or the phone's full name", () => {
  const report = buildReport(broken("Anil anil@mail.test weighs 82.5 kg, pregnant, note: knee"), "/join/SECRET?email=anil@mail.test#Anil", ANDROID)!;
  assert.deepEqual(report, { page: "/join/[code]", error: "TypeError", react: 0, code: ["chunks/0ab-c~1.js:1:2345"], version: report.version, system: "Android 15", browser: "Chrome 143" });
  assert.doesNotMatch(JSON.stringify(report), /anil|mail|82|knee|pregnan|SECRET|secret|Pixel|https?:/i);
});

test("the place in the code is found in a local build and on the live site", () => {
  for (const folder of ["chunks", "immutable/chunks"]) {
    const report = buildReport(broken("x", `TypeError: x\n    at x (https://rozfit.test/_next/static/${folder}/0ab.js:1:2)`), "/", ANDROID);
    assert.deepEqual(report?.code, ["chunks/0ab.js:1:2"], folder);
  }
});

test("the server keeps only listed values, whatever is sent", () => {
  const clean = cleanReport({ page: "/people/anil", error: "Anil", react: "418", code: ["anil", "chunks/a.js:1:2", "chunks/../anil.js:1:2", 5], version: "x", system: "Anil's phone", browser: "Chrome 143", user: "anil", note: "hi" });
  assert.deepEqual(clean, { page: "other", error: "other", react: 0, code: ["chunks/a.js:1:2"], version: "other", system: "other", browser: "Chrome 143" });
  for (const raw of [null, "x", 5]) assert.equal(cleanReport(raw), null);
});

test("no internet, cancelled requests, old files after an update and browser quirks are not reported", () => {
  for (const message of ["Failed to fetch", "Load failed", "The operation was aborted.", "ResizeObserver loop completed with undelivered notifications.", "Loading chunk 12 failed.", "Script error."]) assert.equal(buildReport(broken(message), "/", ANDROID), null, message);
  const abort = new Error("x"); abort.name = "AbortError";
  assert.equal(buildReport(abort, "/", ANDROID), null);
});

test("React's error number, odd errors, pages and phones", () => {
  assert.equal(buildReport(broken("Minified React error #418; visit https://react.dev/errors/418?args[]=Anil"), "/", ANDROID)!.react, 418);
  for (const odd of [undefined, null, "text", 5, {}]) assert.deepEqual([buildReport(odd, "/", "")!.error, buildReport(odd, "/", "")!.code], ["other", []]);
  assert.deepEqual(["/", "/today?date=2026-12-28", "/chats/8f-1", "/join/ABC", "/people/a/b", "/anil"].map(pageOf), ["/", "/today", "/chats/[id]", "/join/[code]", "other", "other"]);
  assert.deepEqual(deviceOf("Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1"), { system: "iOS 26", browser: "Safari 26" });
  assert.deepEqual(deviceOf("Mozilla/5.0 (Linux; Android 14; SM-A15) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36"), { system: "Android 14", browser: "Samsung Internet 28" });
});

test("the page list matches the app", () => {
  const files = readdirSync(fileURLToPath(new URL("../../app", import.meta.url)), { recursive: true }).map(String).filter((file) => /(^|\/)page\.tsx$/.test(file));
  assert.deepEqual(files.map((file) => `/${file.replace(/\([^)]*\)\//g, "").replace(/\/?page\.tsx$/, "")}`).sort(), [...PAGES].sort());
});
