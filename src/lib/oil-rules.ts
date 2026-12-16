// Matcher et køretøj mod de bekræftede regler (oil_rules). Ren logik, testes direkte.
import { normalizeSpec, type Product } from "./spec.ts";

// En regel gælder kun, hvis ALLE dens udfyldte felter passer. Den mest specifikke regel vinder.

export type OilRule = {
  id: number;
  make: string;
  model: string | null;
  variant: string | null;
  engine_code: string | null;
  fuel: string | null;
  year_from: number | null;
  year_to: number | null;
  spec: string;
  product_slug: string | null;
  note: string | null;
};

export type VehicleForMatch = {
  make: string;
  model: string;
  variant: string | null;
  engine_code: string | null;
  fuel: string | null;
  model_year: number | null;
  first_registration: string | Date | null;
};

const eq = (a: string | null | undefined, b: string | null | undefined) =>
  !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

export function vehicleYear(v: VehicleForMatch): number | null {
  if (v.model_year) return v.model_year;
  if (!v.first_registration) return null;
  const d = typeof v.first_registration === "string" ? v.first_registration : v.first_registration.toISOString();
  return Number(d.slice(0, 4)) || null;
}

/** Point for hvor specifik en regel er. Motorkode slår alt andet. */
function score(r: OilRule): number {
  return (r.engine_code ? 16 : 0) + (r.variant ? 4 : 0) + (r.model ? 2 : 0) + (r.year_from || r.year_to ? 1 : 0) + (r.fuel ? 1 : 0);
}

export function ruleApplies(r: OilRule, v: VehicleForMatch): boolean {
  if (!eq(r.make, v.make)) return false;
  if (r.model && !eq(r.model, v.model)) return false;
  if (r.variant && !eq(r.variant, v.variant)) return false;
  if (r.engine_code && !eq(r.engine_code, v.engine_code)) return false;
  if (r.fuel && !eq(r.fuel, v.fuel)) return false;
  if (r.year_from || r.year_to) {
    const y = vehicleYear(v);
    if (y === null) return false;
    if (r.year_from && y < r.year_from) return false;
    if (r.year_to && y > r.year_to) return false;
  }
  // En regel uden model og uden motorkode ville gælde et helt mærke – for bredt til at stole på
  return !!(r.model || r.engine_code);
}

/** Alle regler med den højeste specificitet (flere kan gælde, f.eks. to godkendte specifikationer). */
export function matchRules(rules: OilRule[], v: VehicleForMatch): OilRule[] {
  const hits = rules.filter((r) => ruleApplies(r, v));
  if (!hits.length) return [];
  const best = Math.max(...hits.map(score));
  return hits.filter((r) => score(r) === best);
}

// ---- Validering af nye regler fra admin ----

export type RuleInput = {
  make: string; model: string; variant: string; engine_code: string; fuel: string;
  year_from: string; year_to: string; spec: string; product_slug: string; note: string;
};

export type RuleRow = Omit<OilRule, "id">;

/** Validerer en regel. Olien skal nævne kravet ordret i EMKAs datablad – ellers afvises den. */
export function validateRule(f: RuleInput, catalog: Product[]): { error: string } | { rule: RuleRow } {
  const t = (s: string, max: number) => s.trim().slice(0, max) || null;
  const make = t(f.make, 60);
  const spec = t(f.spec, 80);
  if (!make) return { error: "Mærke mangler." };
  if (!spec || normalizeSpec(spec).length < 3) return { error: "Skriv kravet fra producenten, f.eks. VW 504 00." };
  const model = t(f.model, 80);
  const engine_code = t(f.engine_code, 20)?.toUpperCase() ?? null;
  if (!model && !engine_code) return { error: "Reglen skal mindst gælde en model eller en motorkode." };
  const year = (s: string) => {
    const v = s.trim();
    if (!v) return null;
    const n = Number(v);
    return Number.isInteger(n) && n >= 1950 && n <= 2100 ? n : NaN;
  };
  const year_from = year(f.year_from);
  const year_to = year(f.year_to);
  if (Number.isNaN(year_from) || Number.isNaN(year_to)) return { error: "Årgang skal være et årstal, f.eks. 2015." };
  if (year_from && year_to && year_from > year_to) return { error: "Årgang fra er efter årgang til." };

  let product_slug: string | null = null;
  if (f.product_slug.trim()) {
    const p = catalog.find((x) => x.slug === f.product_slug.trim());
    if (!p) return { error: "Ukendt produkt." };
    const q = normalizeSpec(spec);
    if (![...p.approvals, ...p.specs].some((s) => normalizeSpec(s).includes(q)))
      return { error: `${p.name} nævner ikke "${spec}" i EMKAs datablad. Vælg en anden olie, eller lad feltet stå tomt.` };
    product_slug = p.slug;
  }
  return {
    rule: {
      make: make.toUpperCase(), model: model?.toUpperCase() ?? null, variant: t(f.variant, 120), engine_code,
      fuel: t(f.fuel, 30), year_from, year_to, spec, product_slug, note: t(f.note, 300),
    },
  };
}
