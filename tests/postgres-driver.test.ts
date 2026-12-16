// Kører importen gennem den rigtige Postgres-driver (postgres.js), som bruges i produktion.
// PGlite startes som Postgres-server på en tilfældig port, så testen ikke kræver Docker.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createReadStream } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { openDb } from "../src/lib/db.ts";
import { importDmr } from "../src/lib/dmr-import.ts";
import { matchRules, type OilRule } from "../src/lib/oil-rules.ts";

test("postgres.js: import, regel og opslag", async () => {
  const pg = await PGlite.create();
  const port = 15000 + Math.floor(Math.random() * 1000);
  const server = new PGLiteSocketServer({ db: pg, port, host: "127.0.0.1" });
  await server.start();
  const db = await openDb(`postgres://postgres:postgres@127.0.0.1:${port}/postgres`);
  try {
    const r = await importDmr(db, createReadStream(new URL("./fixtures/dmr-sample.zip", import.meta.url)), {
      sourceName: "pg.zip", zipped: true, batchSize: 1,
    });
    assert.equal(r.vehicles, 2);
    const [v] = await db.query<{ make: string; kw: number; first_registration: Date }>(
      `select make, kw, first_registration from vehicles where plate = 'TE01234'`,
    );
    assert.equal(v.make, "VOLVO");
    assert.equal(typeof v.kw, "number");
    await db.query(
      `insert into oil_rules (make, engine_code, spec, created_by) values ($1, $2, $3, 'test')`,
      ["VOLVO", "D5204T7", "VCC RBS0-2AE"],
    );
    const rules = await db.query<OilRule>(`select id::int as id, make, model, variant, engine_code, fuel, year_from, year_to, spec, product_slug, note from oil_rules`);
    const veh = (await db.query<Parameters<typeof matchRules>[1]>(`select * from vehicles where plate = 'TE01234'`))[0];
    assert.equal(matchRules(rules, veh).length, 1);
    const id = "00000000-0000-4000-8000-000000000001";
    await db.query(`insert into oil_requests (id, name, vehicle) values ($1, $2, $3::text::jsonb)`, [id, "Test", JSON.stringify(veh)]);
    const [req] = await db.query<{ vehicle: { make: string } }>(`select vehicle from oil_requests where id = $1`, [id]);
    assert.equal(req.vehicle.make, "VOLVO", "jsonb kommer tilbage som objekt");
  } finally {
    await db.close();
    await server.stop();
    await pg.close();
  }
});
