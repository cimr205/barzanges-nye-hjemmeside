import { test } from "node:test";
import assert from "node:assert/strict";
import { createToken, rateLimiter, verifyToken } from "../src/lib/session.ts";

test("gyldig token accepteres, forfalsket/udløbet afvises", () => {
  const t = createToken("hemmelig", 1000);
  assert.ok(verifyToken(t, "hemmelig", 2000));
  assert.ok(!verifyToken(t, "forkert", 2000));
  assert.ok(!verifyToken(t.replace(/^\d+/, "9999999999999"), "hemmelig", 2000), "ændret udløb");
  assert.ok(!verifyToken(t, "hemmelig", 1000 + 8 * 86_400_000), "udløbet");
  assert.ok(!verifyToken(undefined, "hemmelig"));
  assert.ok(!verifyToken("abc", "hemmelig"));
  assert.ok(!verifyToken(t, ""), "uden hemmelighed");
});

test("rateLimiter", () => {
  const ok = rateLimiter(2, 1000);
  assert.ok(ok("a", 0));
  assert.ok(ok("a", 10));
  assert.ok(!ok("a", 20));
  assert.ok(ok("b", 20), "andre nøgler påvirkes ikke");
  assert.ok(ok("a", 1500), "nyt vindue");
});
