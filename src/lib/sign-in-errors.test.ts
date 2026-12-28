import assert from "node:assert/strict";
import test from "node:test";
import { signInProblem } from "./sign-in-errors.ts";

test("sign-in problems are told in plain words, never the server's", () => {
  assert.equal(signInProblem({ message: "Failed to fetch", status: 0 }, true), "You seem to be offline. Your answers are safe. Try again.");
  assert.doesNotMatch(signInProblem({ message: "Load failed" }), /answers/);
  assert.match(signInProblem({ message: "Error sending magic link email", status: 500 }), /our side/);
  assert.match(signInProblem({ message: "email rate limit exceeded", status: 429 }), /Too many codes/);
  assert.match(signInProblem({ message: "For security purposes, you can only request this after 42 seconds." }), /Too many codes/);
  assert.match(signInProblem({ message: "Token has expired or is invalid", status: 403, code: "otp_expired" }), /didn’t work or has expired/);
  assert.match(signInProblem({ message: "Unable to validate email address: invalid format", status: 400 }), /email address/);
  assert.equal(signInProblem({ message: "Database error saving new user", status: 500 }), "That didn’t work. Please try again in a moment.");
});
