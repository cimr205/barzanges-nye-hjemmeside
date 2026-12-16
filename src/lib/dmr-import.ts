// Import af Motorstyrelsens statistikudtræk: zip-strøm → inflate → poster → Postgres i batches.
// Hele filen (7 GB zip, ~160 GB XML) læses som strøm; kun én batch ligger i hukommelsen ad gangen.
import { Transform, type Readable, type TransformCallback } from "node:stream";
import { createInflateRaw } from "node:zlib";
import type { Db } from "./db.ts";
import { RecordSplitter, parseRecord, type DmrVehicle } from "./dmr-parse.ts";

/** Fjerner zip-filens lokale header, så resten kan sendes direkte til inflateRaw. Kun første fil i arkivet. */
export class ZipEntryStream extends Transform {
  private head: Buffer | null = Buffer.alloc(0);
  _transform(chunk: Buffer, _enc: BufferEncoding, cb: TransformCallback) {
    if (this.head === null) return cb(null, chunk);
    const buf = Buffer.concat([this.head, chunk]);
    if (buf.length < 30) {
      this.head = buf;
      return cb();
    }
    if (buf.readUInt32LE(0) !== 0x04034b50) return cb(new Error("Ikke en zip-fil (forkert signatur)"));
    const method = buf.readUInt16LE(8);
    if (method !== 8) return cb(new Error(`Zip-komprimering ${method} understøttes ikke (kun deflate)`));
    const start = 30 + buf.readUInt16LE(26) + buf.readUInt16LE(28);
    if (buf.length < start) {
      this.head = buf;
      return cb();
    }
    this.head = null;
    cb(null, buf.subarray(start));
  }
}

const COLS = [
  "plate", "kind", "make", "model", "variant", "type_name", "engine_code",
  "fuel", "kw", "ccm", "model_year", "first_registration", "import_id",
] as const;
const TYPES = ["text", "text", "text", "text", "text", "text", "text", "text", "int", "int", "int", "date", "bigint"];

const UPSERT = `
insert into vehicles (${COLS.join(", ")})
select * from unnest(${TYPES.map((t, i) => `$${i + 1}::${t}[]`).join(", ")})
on conflict (plate) do update set
  ${COLS.filter((c) => c !== "plate").map((c) => `${c} = excluded.${c}`).join(",\n  ")}
where vehicles.import_id <> excluded.import_id
   or coalesce(excluded.first_registration, '1900-01-01') >= coalesce(vehicles.first_registration, '1900-01-01')
`;

async function flush(db: Db, batch: Map<string, DmrVehicle>, importId: number) {
  if (!batch.size) return;
  const rows = [...batch.values()];
  const cols: unknown[][] = COLS.map(() => []);
  for (const v of rows) {
    const vals = [v.plate, v.kind, v.make, v.model, v.variant, v.typeName, v.engineCode, v.fuel, v.kw, v.ccm, v.modelYear, v.firstRegistration, importId];
    vals.forEach((x, i) => cols[i].push(x));
  }
  await db.query(UPSERT, cols);
  batch.clear();
}

export type ImportResult = { importId: number; records: number; vehicles: number };

/**
 * Importerer en strøm (zip eller ren XML) til tabellen vehicles.
 * Først når hele filen er læst, slettes køretøjer der ikke længere er registreret.
 * Fejler importen undervejs, beholdes de gamle data.
 */
export async function importDmr(
  db: Db,
  source: Readable,
  opts: { sourceName: string; zipped: boolean; batchSize?: number; log?: (m: string) => void },
): Promise<ImportResult> {
  const log = opts.log ?? (() => {});
  const batchSize = opts.batchSize ?? 5000;
  const [{ id }] = await db.query<{ id: string }>(`insert into dmr_imports (source_file) values ($1) returning id`, [opts.sourceName]);
  const importId = Number(id);

  let records = 0;
  let vehicles = 0;
  const batch = new Map<string, DmrVehicle>();
  const splitter = new RecordSplitter((rec) => {
    records++;
    const v = parseRecord(rec);
    if (!v) return;
    const prev = batch.get(v.plate);
    // Samme nummerplade kan optræde flere gange: behold den nyeste registrering
    if (!prev || (v.firstRegistration ?? "") >= (prev.firstRegistration ?? "")) batch.set(v.plate, v);
  });

  try {
    const stream = opts.zipped ? source.pipe(new ZipEntryStream()).pipe(createInflateRaw()) : source;
    const decoder = new TextDecoder("utf-8");
    let lastLog = Date.now();
    for await (const chunk of stream) {
      splitter.push(typeof chunk === "string" ? chunk : decoder.decode(chunk as Buffer, { stream: true }));
      if (splitter.pending > 50_000_000) throw new Error("Ukendt XML-format: ingen poster fundet i 50 MB");
      if (batch.size >= batchSize) {
        vehicles += batch.size;
        await flush(db, batch, importId);
      }
      if (Date.now() - lastLog > 30_000) {
        lastLog = Date.now();
        log(`${records.toLocaleString("da-DK")} poster læst, ${vehicles.toLocaleString("da-DK")} køretøjer gemt`);
      }
    }
    splitter.push(decoder.decode());
    vehicles += batch.size;
    await flush(db, batch, importId);

    if (vehicles === 0) throw new Error("Importen fandt ingen registrerede køretøjer – gamle data bevares");
    await db.query(`delete from vehicles where import_id <> $1`, [importId]);
    await db.query(`update dmr_imports set status = 'done', finished_at = now(), records = $2, vehicles = $3 where id = $1`, [importId, records, vehicles]);
    log(`Færdig: ${records} poster, ${vehicles} registrerede køretøjer`);
    return { importId, records, vehicles };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await db.query(`update dmr_imports set status = 'failed', finished_at = now(), records = $2, vehicles = $3, error = $4 where id = $1`, [importId, records, vehicles, msg]);
    throw e;
  }
}
