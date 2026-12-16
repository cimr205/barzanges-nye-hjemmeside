import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  filterProducts,
  formatPlate,
  normalizePlate,
  normalizeSpec,
  searchBySpec,
  type Product,
} from "../src/lib/spec.ts";

const products: Product[] = JSON.parse(readFileSync(new URL("../data/catalog.json", import.meta.url), "utf8"));

test("kataloget: 49 motorolier + bekræftede ATF/gearolier, gyldige varenumre", () => {
  const count = (c: string) => products.filter((p) => p.category === c).length;
  assert.equal(count("pc-engine") + count("hd-engine"), 49, "alle motorolier fra indholdsfortegnelsen");
  assert.equal(count("atf"), 8);
  assert.equal(count("gear"), 13);
  const arts = products.flatMap((p) => p.variants.map((v) => v.artNo));
  assert.ok(arts.every((a) => /^\d{7}$/.test(a)));
  assert.equal(new Set(arts).size, arts.length, "ingen varenumre to gange");
  assert.equal(new Set(products.map((p) => p.slug)).size, products.length, "unikke slugs");
  for (const p of products) {
    assert.ok(p.variants.length > 0, `${p.name} har varenumre`);
    assert.ok(p.description.length > 40, `${p.name} har beskrivelse`);
  }
});

test("stikprøver stemmer med PDF'en", () => {
  const ll = products.find((p) => p.name === "Supersint LL FE SAE 0W20")!;
  assert.deepEqual(ll.approvals, ["VW 508 00", "509 00"]);
  assert.equal(ll.variants.find((v) => v.size === "5 L")?.artNo, "0126050");
  // Varenummer 1372030 tilhører Multigear MDL 80W90 LS og må ikke ende på et andet produkt
  assert.ok(!products.some((p) => p.variants.some((v) => v.artNo === "1372030")));
  assert.equal(products.find((p) => p.name === "Syntogear 75W FE")?.variants[0].artNo, "1120475");
  const rec = products.find((p) => p.name === "Record HD 20W50")!;
  assert.equal(rec.variants.find((v) => v.size === "Tank")?.artNo, "0806500");
});

test("normalizeSpec ignorerer mellemrum, punktum og bindestreger", () => {
  assert.equal(normalizeSpec("VW 504.00"), normalizeSpec("vw 504 00"));
  assert.equal(normalizeSpec("BMW LL-04"), normalizeSpec("BMW Longlife-04"));
  assert.equal(normalizeSpec("Mercedes-Benz 229.51"), normalizeSpec("MB 229.51"));
});

test("searchBySpec finder godkendelser før 'kan bruges med'", () => {
  const res = searchBySpec(products, "VW 508 00");
  assert.ok(res.length > 0);
  assert.equal(res[0].level, "approval");
  assert.equal(res[0].product.name, "Supersint LL FE SAE 0W20");
});

test("searchBySpec giver intet ved for kort eller ukendt søgning", () => {
  assert.deepEqual(searchBySpec(products, "vw"), []);
  assert.deepEqual(searchBySpec(products, "findes ikke 999"), []);
});

test("filterProducts filtrerer på viskositet og kategori", () => {
  const r = filterProducts(products, { viscosity: "5W30", category: "pc-engine" });
  assert.ok(r.length > 5);
  assert.ok(r.every((p) => p.viscosity === "5W30" && p.category === "pc-engine"));
});

test("normalizePlate", () => {
  assert.equal(normalizePlate("ab 12 345"), "AB12345");
  assert.equal(normalizePlate("ab-12345"), "AB12345");
  assert.equal(normalizePlate("12345"), null);
  assert.equal(normalizePlate("a"), null);
  assert.equal(normalizePlate("<script>"), null);
  assert.equal(formatPlate("AB12345"), "AB 12 345");
});
