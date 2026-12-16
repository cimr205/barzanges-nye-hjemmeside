import { test } from "node:test";
import assert from "node:assert/strict";
import { readFields, validateRequest } from "../src/lib/request-validation.ts";

const base = { plate: "", make: "", model: "", year: "", fuel: "", spec: "", name: "Ole", email: "", phone: "", message: "" };

test("kræver navn og kontakt", () => {
  assert.deepEqual(validateRequest({ ...base, name: "" }), { error: "Skriv dit navn." });
  assert.match((validateRequest({ ...base, plate: "AB12345" }) as { error: string }).error, /e-mail eller telefon/);
});

test("kræver nummerplade eller mærke+model", () => {
  assert.match((validateRequest({ ...base, phone: "12345678" }) as { error: string }).error, /mærke og model/);
  assert.deepEqual(validateRequest({ ...base, phone: "12345678", make: "VW", model: "Golf" }), { plate: null });
});

test("normaliserer nummerplade og afviser forkerte værdier", () => {
  assert.deepEqual(validateRequest({ ...base, phone: "+45 12 34 56 78", plate: "ab 12 345" }), { plate: "AB12345" });
  assert.match((validateRequest({ ...base, phone: "12345678", plate: "<x>" }) as { error: string }).error, /Nummerpladen/);
  assert.match((validateRequest({ ...base, email: "ikke-en-mail", plate: "AB12345" }) as { error: string }).error, /E-mail/);
  assert.match((validateRequest({ ...base, phone: "12", plate: "AB12345" }) as { error: string }).error, /Telefon/);
  assert.match((validateRequest({ ...base, phone: "12345678", plate: "AB12345", year: "18" }) as { error: string }).error, /Årgang/);
});

test("readFields trimmer og afkorter", () => {
  const f = readFields((k) => (k === "name" ? "  " + "x".repeat(500) : k === "year" ? "201899" : null));
  assert.equal(f.name.length, 100);
  assert.equal(f.year, "2018");
  assert.equal(f.email, "");
});
