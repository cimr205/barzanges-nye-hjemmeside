// Databaselag: Postgres (postgres.js) når DATABASE_URL er sat, ellers PGlite i .data/pglite til lokal udvikling.
// Begge bruger almindelig SQL med $1, $2 ... parametre.
// Relative imports, så filen også kan bruges af importjobbet og tests (node med type-stripping).
import path from "node:path";
import { SCHEMA } from "./schema.ts";

export type Db = {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  close(): Promise<void>;
};

async function connect(url: string | undefined): Promise<Db> {
  if (url && url.startsWith("postgres")) {
    const { default: postgres } = await import("postgres");
    const sql = postgres(url, { max: 5, idle_timeout: 30, onnotice: () => {} });
    return {
      query: async <T,>(q: string, params: unknown[] = []) =>
        (await sql.unsafe(q, params as never[])) as unknown as T[],
      close: () => sql.end({ timeout: 5 }),
    };
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = url?.startsWith("memory") ? undefined : (url ?? path.join(process.cwd(), ".data", "pglite"));
  const pg = new PGlite(dir);
  return {
    query: async <T,>(q: string, params: unknown[] = []) => (await pg.query<T>(q, params)).rows,
    close: () => pg.close(),
  };
}

export async function migrate(db: Db): Promise<void> {
  for (const stmt of splitSql(SCHEMA)) await db.query(stmt);
}

export function splitSql(sql: string): string[] {
  return sql
    .replace(/--.*$/gm, "")
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Åbner en ny forbindelse og kører skemaet. Til scripts og tests. */
export async function openDb(url = process.env.DATABASE_URL): Promise<Db> {
  const db = await connect(url);
  await migrate(db);
  return db;
}

// Én delt forbindelse pr. serverproces (Next.js genbruger modulet mellem requests).
const g = globalThis as unknown as { __emkaDb?: Promise<Db> };
export function getDb(): Promise<Db> {
  g.__emkaDb ??= openDb().catch((e) => {
    g.__emkaDb = undefined;
    throw e;
  });
  return g.__emkaDb;
}
