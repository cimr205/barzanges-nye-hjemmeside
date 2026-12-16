// Ren logik uden Next/JSON-imports, så den kan testes direkte med `node --test`.

export type Category = "pc-engine" | "hd-engine" | "atf" | "gear";

export type Variant = { artNo: string; size: string; pu: number };

export type Product = {
  slug: string;
  name: string;
  category: Category;
  viscosity: string | null;
  page: number;
  tagline: string | null;
  description: string;
  /** Officielle producentgodkendelser ("Manufacturer approvals") */
  approvals: string[];
  /** "Can be used with" – egnet til, men ikke nødvendigvis godkendt */
  specs: string[];
  variants: Variant[];
};

export const CATEGORY_LABEL: Record<Category, string> = {
  "pc-engine": "Personbil",
  "hd-engine": "Lastbil & blandet flåde",
  atf: "Automatgear (ATF/CVT/DCT)",
  gear: "Gear- og akselolie",
};

/**
 * Normaliserer en specifikation, så "VW 504.00", "vw 504 00" og "VW50400" matcher hinanden.
 * "Longlife" forkortes til "ll", så "BMW LL-04" matcher "BMW Longlife-04".
 */
export function normalizeSpec(s: string): string {
  return s
    .toLowerCase()
    .replace(/long\s*life/g, "ll")
    .replace(/mercedes(-benz)?/g, "mb")
    .replace(/volkswagen/g, "vw")
    .replace(/[\s.\-_™®]/g, "");
}

export type SpecMatch = { product: Product; level: "approval" | "compatible"; matched: string };

/**
 * Finder produkter hvis tekst i kataloget indeholder specifikationen.
 * Godkendelser rangeres før "kan bruges med". Ingen fuzzy matching: hellere intet svar end et forkert.
 */
export function searchBySpec(products: Product[], query: string): SpecMatch[] {
  const q = normalizeSpec(query);
  if (q.length < 3) return [];
  const out: SpecMatch[] = [];
  for (const product of products) {
    const approval = product.approvals.find((a) => normalizeSpec(a).includes(q));
    if (approval) {
      out.push({ product, level: "approval", matched: approval });
      continue;
    }
    const spec = product.specs.find((a) => normalizeSpec(a).includes(q));
    if (spec) out.push({ product, level: "compatible", matched: spec });
  }
  return out.sort((a, b) => (a.level === b.level ? 0 : a.level === "approval" ? -1 : 1));
}

/** Fritekstsøgning på navn, viskositet og specifikationer. */
export function filterProducts(
  products: Product[],
  opts: { q?: string; viscosity?: string; category?: string },
): Product[] {
  const q = opts.q ? normalizeSpec(opts.q) : "";
  return products.filter((p) => {
    if (opts.category && p.category !== opts.category) return false;
    if (opts.viscosity && p.viscosity !== opts.viscosity) return false;
    if (!q) return true;
    return [p.name, p.viscosity ?? "", p.tagline ?? "", ...p.approvals, ...p.specs].some((t) => normalizeSpec(t).includes(q));
  });
}

/** Sorterer viskositeter som 0W8 < 0W16 < 0W20 < 5W30 < 10W40. */
export function compareViscosity(a: string, b: string): number {
  const parse = (v: string) => v.split("W").map((n) => Number(n) || 0);
  const [a1, a2] = parse(a);
  const [b1, b2] = parse(b);
  return a1 - b1 || a2 - b2;
}

/**
 * Danske nummerplader: store bogstaver, uden mellemrum.
 * Almindelige plader er 2 bogstaver + 5 cifre; ønskeplader er 2-7 tegn (bogstaver/cifre).
 */
export function normalizePlate(input: string): string | null {
  const p = input.toUpperCase().replace(/[\s-]/g, "");
  if (!/^[A-ZÆØÅ0-9]{2,7}$/.test(p)) return null;
  if (!/[A-ZÆØÅ]/.test(p)) return null;
  return p;
}

export function formatPlate(plate: string): string {
  const m = plate.match(/^([A-Z]{2})(\d{2})(\d{3})$/);
  return m ? `${m[1]} ${m[2]} ${m[3]}` : plate;
}
