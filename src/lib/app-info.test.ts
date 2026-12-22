import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { APP_VERSION, isReviewer, legalReady, OWNER } from "./app-info.ts";

test("the version in Settings is the one in package.json", () => {
  assert.equal(APP_VERSION, JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")).version);
});

test("Privacy and Terms stay hidden until every owner detail is filled in", () => {
  assert.equal(legalReady, Object.values(OWNER).every(Boolean));
});

test("the password box is only for the reviewer's email, and off while none is set", () => {
  assert.equal(isReviewer("", ""), false);
  assert.equal(isReviewer("someone@mail.test", ""), false);
  assert.equal(isReviewer(" Review@Mail.test ", "review@mail.test"), true);
  assert.equal(isReviewer("someone@mail.test", "review@mail.test"), false);
});
