import { test } from "node:test";
import assert from "node:assert/strict";
import { createReadStream, readFileSync } from "node:fs";
import { Readable } from "node:stream";
import { openDb } from "../src/lib/db.ts";
import { importDmr } from "../src/lib/dmr-import.ts";
import { cleanEngineCode, parseRecord, RecordSplitter } from "../src/lib/dmr-parse.ts";

const fixture = (f: string) => new URL(`./fixtures/${f}`, import.meta.url);

test("parseRecord læser tekniske felter og springer afmeldte over", () => {
  const recs: string[] = [];
  const s = new RecordSplitter((r) => recs.push(r));
  const xml = readFileSync(fixture("dmr-sample.xml"), "utf8");
  // små bidder for at teste at poster kan deles over flere chunks
  for (let i = 0; i < xml.length; i += 97) s.push(xml.slice(i, i + 97));
  assert.equal(recs.length, 3);
  const [volvo, afmeldt, vw] = recs.map(parseRecord);
  assert.equal(afmeldt, null);
  assert.deepEqual(
    { make: volvo!.make, model: volvo!.model, engine: volvo!.engineCode, fuel: volvo!.fuel, plate: volvo!.plate },
    { make: "VOLVO", model: "V60", engine: "D5204T7", fuel: "Diesel", plate: "TE01234" },
  );
  assert.equal(vw!.engineCode, "CHY");
  for (const v of [volvo, vw]) assert.ok(!JSON.stringify(v).includes("XXXXXXXX"), "stelnummer gemmes ikke");
});

test("cleanEngineCode", () => {
  assert.equal(cleanEngineCode("*CHY??????*"), "CHY");
  assert.equal(cleanEngineCode("d5204t7"), "D5204T7");
  assert.equal(cleanEngineCode("???"), null);
  assert.equal(cleanEngineCode("12345"), null);
  assert.equal(cleanEngineCode(null), null);
});

test("importDmr: zip → database, og næste import fjerner afmeldte", async () => {
  const db = await openDb("memory://");
  const r1 = await importDmr(db, createReadStream(fixture("dmr-sample.zip")), { sourceName: "a.zip", zipped: true, batchSize: 1 });
  assert.equal(r1.records, 3);
  assert.equal(r1.vehicles, 2);
  const rows = await db.query<{ plate: string; engine_code: string }>(`select plate, engine_code from vehicles order by plate`);
  assert.deepEqual(rows.map((r) => r.plate), ["TE01234", "TE21234"]);

  // Ny import hvor kun Volvoen er med: VW'en skal forsvinde
  const xml = readFileSync(fixture("dmr-sample.xml"), "utf8");
  const onlyVolvo = xml.replace(/<ns:Statistik>(?:(?!<\/ns:Statistik>)[\s\S])*TE21234[\s\S]*?<\/ns:Statistik>/, "");
  const r2 = await importDmr(db, Readable.from([onlyVolvo]), { sourceName: "b.xml", zipped: false });
  assert.equal(r2.vehicles, 1);
  const left = await db.query<{ plate: string }>(`select plate from vehicles`);
  assert.deepEqual(left.map((r) => r.plate), ["TE01234"]);
  const imports = await db.query<{ status: string }>(`select status from dmr_imports order by id`);
  assert.deepEqual(imports.map((i) => i.status), ["done", "done"]);
  await db.close();
});

test("importDmr: tom fil beholder gamle data og markerer fejl", async () => {
  const db = await openDb("memory://");
  await importDmr(db, createReadStream(fixture("dmr-sample.zip")), { sourceName: "a.zip", zipped: true });
  await assert.rejects(importDmr(db, Readable.from(["<x></x>"]), { sourceName: "tom.xml", zipped: false }));
  const n = await db.query<{ n: number }>(`select count(*)::int as n from vehicles`);
  assert.equal(n[0].n, 2);
  const last = await db.query<{ status: string }>(`select status from dmr_imports order by id desc limit 1`);
  assert.equal(last[0].status, "failed");
  await db.close();
});
