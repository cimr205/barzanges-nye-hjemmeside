import { test } from "node:test";
import assert from "node:assert/strict";
import { matchRules, type OilRule } from "../src/lib/oil-rules.ts";

const rule = (p: Partial<OilRule>): OilRule => ({
  id: 1, make: "VOLKSWAGEN", model: null, variant: null, engine_code: null, fuel: null,
  year_from: null, year_to: null, spec: "VW 504 00", product_slug: null, note: null, ...p,
});
const golf = {
  make: "VOLKSWAGEN", model: "GOLF", variant: "2.0 TDI", engine_code: "CRB",
  fuel: "Diesel", model_year: 2016, first_registration: "2016-03-01",
};

test("motorkode vinder over model", () => {
  const rules = [rule({ id: 1, model: "GOLF", spec: "VW 507 00" }), rule({ id: 2, engine_code: "CRB", spec: "VW 504 00" })];
  assert.deepEqual(matchRules(rules, golf).map((r) => r.id), [2]);
});

test("alle felter skal passe", () => {
  assert.deepEqual(matchRules([rule({ model: "GOLF", fuel: "Benzin" })], golf), []);
  assert.deepEqual(matchRules([rule({ model: "GOLF", year_from: 2017 })], golf), []);
  assert.deepEqual(matchRules([rule({ model: "golf", year_from: 2013, year_to: 2019 })], golf).length, 1);
});

test("en regel for et helt mærke bruges ikke", () => {
  assert.deepEqual(matchRules([rule({})], golf), []);
});

test("flere regler med samme specificitet returneres alle", () => {
  const rules = [rule({ id: 1, engine_code: "CRB", spec: "VW 504 00" }), rule({ id: 2, engine_code: "CRB", spec: "VW 507 00" })];
  assert.equal(matchRules(rules, golf).length, 2);
});

test("årgang falder tilbage på første registrering", () => {
  const v = { ...golf, model_year: null };
  assert.equal(matchRules([rule({ model: "GOLF", year_from: 2016, year_to: 2016 })], v).length, 1);
});

import { readFileSync } from "node:fs";
import { validateRule, type RuleInput } from "../src/lib/oil-rules.ts";
import type { Product } from "../src/lib/spec.ts";

const catalog: Product[] = JSON.parse(readFileSync(new URL("../data/catalog.json", import.meta.url), "utf8"));
const input = (p: Partial<RuleInput>): RuleInput => ({
  make: "volkswagen", model: "", variant: "", engine_code: "", fuel: "", year_from: "", year_to: "",
  spec: "VW 508 00", product_slug: "", note: "", ...p,
});

test("validateRule kræver model eller motorkode", () => {
  assert.match((validateRule(input({}), catalog) as { error: string }).error, /model eller en motorkode/);
  const ok = validateRule(input({ engine_code: "dtta" }), catalog) as { rule: { engine_code: string; make: string } };
  assert.equal(ok.rule.engine_code, "DTTA");
  assert.equal(ok.rule.make, "VOLKSWAGEN");
});

test("validateRule afviser olie der ikke nævner kravet", () => {
  const bad = validateRule(input({ model: "GOLF", product_slug: "supersint-fe-5w40" }), catalog);
  assert.ok("error" in bad && /nævner ikke/.test(bad.error));
  const good = validateRule(input({ model: "GOLF", product_slug: "supersint-ll-fe-sae-0w20" }), catalog);
  assert.ok("rule" in good && good.rule.product_slug === "supersint-ll-fe-sae-0w20");
});

test("validateRule tjekker årstal", () => {
  assert.ok("error" in validateRule(input({ model: "GOLF", year_from: "15" }), catalog));
  assert.ok("error" in validateRule(input({ model: "GOLF", year_from: "2019", year_to: "2015" }), catalog));
});
