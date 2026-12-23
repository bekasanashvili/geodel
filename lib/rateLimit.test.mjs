import { test } from "node:test";
import assert from "node:assert/strict";
import { rateLimit } from "./rateLimit.js";

test("5 per minute, 6th blocks for 15 minutes", () => {
  const k = "t1", t0 = 1_000_000;
  for (let i = 0; i < 5; i++) assert.equal(rateLimit(k, { now: t0 + i }).ok, true);
  assert.equal(rateLimit(k, { now: t0 + 10 }).ok, false);
  assert.equal(rateLimit(k, { now: t0 + 14 * 60_000 }).ok, false); // still blocked
  assert.equal(rateLimit(k, { now: t0 + 15 * 60_000 + 11 }).ok, true); // block over
});

test("window resets after a minute", () => {
  const k = "t2", t0 = 2_000_000;
  for (let i = 0; i < 5; i++) rateLimit(k, { now: t0 });
  assert.equal(rateLimit(k, { now: t0 + 60_000 }).ok, true);
});
