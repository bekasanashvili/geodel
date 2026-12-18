import { test } from "node:test";
import assert from "node:assert/strict";
import { parseGel, amounts, feeFor, normalizePhone, trackingCode, cleanCode, validIdCode } from "./util.js";

test("parseGel", () => {
  assert.equal(parseGel("50"), 5000);
  assert.equal(parseGel("12,5"), 1250);
  assert.equal(parseGel("0.07"), 7);
  assert.equal(parseGel(""), 0);
  assert.equal(parseGel("-1"), null);
  assert.equal(parseGel("1.234"), null);
  assert.equal(parseGel("abc"), null);
});

test("amounts: spec examples (item 50, fee 6)", () => {
  assert.deepEqual(amounts({ codAmount: 5000, fee: 600, feePayer: "sender" }), { collectAmount: 5000, payoutAmount: 4400 });
  assert.deepEqual(amounts({ codAmount: 5000, fee: 600, feePayer: "recipient" }), { collectAmount: 5600, payoutAmount: 5000 });
  assert.deepEqual(amounts({ codAmount: 0, fee: 600, feePayer: "sender" }), { collectAmount: 0, payoutAmount: -600 });
});

test("feeFor: contract vs default", () => {
  const defaults = { tbilisi: 600, region: 1000 };
  assert.equal(feeFor("tbilisi", { role: "individual" }, defaults), 600);
  assert.equal(feeFor("region", { role: "individual" }, defaults), 1000);
  const co = { role: "individual", tariff: { tbilisi: 400, region: 800 } };
  assert.equal(feeFor("tbilisi", co, defaults), 400);
  assert.equal(feeFor("region", { role: "individual" }, defaults), 1000);
});

test("normalizePhone", () => {
  assert.equal(normalizePhone("+995 599 12 34 56"), "599123456");
  assert.equal(normalizePhone("599-123-456"), "599123456");
  assert.equal(normalizePhone("32 212 3456"), null);
  assert.equal(normalizePhone("59912345"), null);
});

test("trackingCode format", () => {
  for (let i = 0; i < 200; i++) assert.match(trackingCode((n) => Math.floor(Math.random() * n)), /^[1-9]\d{9}$/);
  assert.equal(cleanCode(" 123-456 7890 "), "1234567890");
});

test("validIdCode", () => {
  assert.ok(validIdCode("405123456"));
  assert.ok(validIdCode("010 0101 0101"));
  assert.ok(!validIdCode("12345"));
  assert.ok(!validIdCode("40512345a"));
});
