import assert from "node:assert/strict";
import test from "node:test";
import {
  checkLoginRateLimit,
  recordLoginFailure,
  resetLoginRateLimitForTests,
} from "../lib/login-rate-limit.ts";

test("blocks after five failed logins", () => {
  resetLoginRateLimitForTests();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    recordLoginFailure("client", 1_000 + attempt);
  }
  assert.equal(checkLoginRateLimit("client", 2_000).allowed, false);
});

test("forgets failures after the window", () => {
  resetLoginRateLimitForTests();
  recordLoginFailure("client", 0);
  assert.equal(checkLoginRateLimit("client", 10 * 60 * 1000).allowed, true);
});
