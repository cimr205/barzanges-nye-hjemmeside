// Ugentligt importjob: henter Motorstyrelsens nyeste statistikudtræk og opdaterer tabellen vehicles.
// Kører på Railway som cron-service (se railway.importer.json). Kør ALDRIG den fulde import på en laptop:
// filen er ~7 GB zip / ~160 GB XML.
//
//   node scripts/dmr-import.ts               # nyeste fil fra FTP (springes over hvis allerede importeret)
//   node scripts/dmr-import.ts --force       # importér selvom filen er importeret før
//   node scripts/dmr-import.ts --list        # vis filer på FTP-serveren
//   node scripts/dmr-import.ts --file x.zip  # importér en lokal fil (zip eller xml)
import { createReadStream } from "node:fs";
import { PassThrough } from "node:stream";
import { Client } from "basic-ftp";
import { openDb } from "../src/lib/db.ts";
import { importDmr } from "../src/lib/dmr-import.ts";

const HOST = process.env.DMR_FTP_HOST ?? "5.44.137.84";
const DIR = "/ESStatistikListeModtag";
const args = process.argv.slice(2);
const log = (m: string) => console.log(`[dmr ${new Date().toISOString()}] ${m}`);

async function ftp() {
  const client = new Client(60_000);
  await client.access({ host: HOST, user: "anonymous", password: "anonymous@", secure: false });
  return client;
}

async function latestFile(client: Client) {
  const files = (await client.list(DIR)).filter((f) => /^ESStatistikListeModtag-\d{8}-\d{6}\.zip$/.test(f.name));
  files.sort((a, b) => a.name.localeCompare(b.name));
  return files.at(-1);
}

async function main() {
  if (args.includes("--list")) {
    const client = await ftp();
    for (const f of await client.list(DIR)) log(`${f.name}  ${(f.size / 1e9).toFixed(2)} GB`);
    client.close();
    return;
  }

  const db = await openDb();
  try {
    const fileArg = args[args.indexOf("--file") + 1];
    if (args.includes("--file") && fileArg) {
      const r = await importDmr(db, createReadStream(fileArg), { sourceName: fileArg, zipped: fileArg.endsWith(".zip"), log });
      log(`OK ${JSON.stringify(r)}`);
      return;
    }

    const client = await ftp();
    try {
      const file = await latestFile(client);
      if (!file) throw new Error(`Ingen udtræk fundet i ${DIR} på ${HOST}`);
      const done = await db.query(`select 1 from dmr_imports where source_file = $1 and status = 'done'`, [file.name]);
      if (done.length && !args.includes("--force")) {
        log(`${file.name} er allerede importeret – intet at gøre`);
        return;
      }
      log(`Henter ${file.name} (${(file.size / 1e9).toFixed(2)} GB)`);
      const pipe = new PassThrough({ highWaterMark: 4 * 1024 * 1024 });
      const download = client.downloadTo(pipe, `${DIR}/${file.name}`).then(
        () => pipe.end(),
        (e) => pipe.destroy(e),
      );
      const r = await importDmr(db, pipe, { sourceName: file.name, zipped: true, log });
      await download;
      log(`OK ${JSON.stringify(r)}`);
    } finally {
      client.close();
    }
  } finally {
    await db.close();
  }
}

main().catch((e) => {
  console.error(`[dmr] FEJL: ${e instanceof Error ? e.stack : e}`);
  process.exit(1);
});
