import "server-only";
import { getDb } from "./db";
import { matchRules, type OilRule } from "./oil-rules";

export type Vehicle = {
  plate: string;
  kind: string;
  make: string;
  model: string;
  variant: string | null;
  type_name: string | null;
  engine_code: string | null;
  fuel: string | null;
  kw: number | null;
  ccm: number | null;
  model_year: number | null;
  first_registration: string | null;
};

export type LookupResult =
  | { status: "rate_limited" }
  | { status: "found"; vehicle: Vehicle; rules: OilRule[] }
  | { status: "not_found" }
  | { status: "unavailable" };

/** Nummerpladeopslag i vores egen kopi af Motorstyrelsens register (opdateres ugentligt af importjobbet). */
export async function lookupPlate(plate: string): Promise<LookupResult> {
  try {
    const db = await getDb();
    const rows = await db.query<Omit<Vehicle, "first_registration"> & { first_registration: string | Date | null }>(
      `select plate, kind, make, model, variant, type_name, engine_code, fuel, kw, ccm, model_year, first_registration
         from vehicles where plate = $1`,
      [plate],
    );
    if (!rows.length) {
      // Er registret slet ikke importeret endnu, kan vi ikke sige at bilen ikke findes
      const any = await db.query(`select 1 from dmr_imports where status = 'done' limit 1`);
      return any.length ? { status: "not_found" } : { status: "unavailable" };
    }
    const r = rows[0];
    const vehicle: Vehicle = {
      ...r,
      first_registration: r.first_registration instanceof Date ? r.first_registration.toISOString().slice(0, 10) : r.first_registration,
    };
    return { status: "found", vehicle, rules: await rulesFor(vehicle) };
  } catch (e) {
    console.error("Nummerpladeopslag fejlede", e);
    return { status: "unavailable" };
  }
}

export async function rulesFor(v: Vehicle): Promise<OilRule[]> {
  const db = await getDb();
  const rules = await db.query<OilRule>(
    `select id::int as id, make, model, variant, engine_code, fuel, year_from, year_to, spec, product_slug, note
       from oil_rules where lower(make) = lower($1)`,
    [v.make],
  );
  return matchRules(rules, v);
}

export function describeVehicle(v: Pick<Vehicle, "make" | "model" | "variant" | "model_year" | "first_registration">) {
  const year = v.model_year ?? (v.first_registration ? Number(String(v.first_registration).slice(0, 4)) : null);
  const titleCase = (s: string) => s.toLowerCase().replace(/(^|[\s-])\p{L}/gu, (m) => m.toUpperCase());
  return [titleCase(v.make), v.model, v.variant, year ? `(${year})` : null].filter(Boolean).join(" ");
}
