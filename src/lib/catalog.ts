import data from "../../data/catalog.json";
import { compareViscosity, type Product } from "./spec";

// data/catalog.json genereres af scripts/extract-catalog.mjs fra EMKA Automotive 2026-kataloget.
export const products = data as Product[];

export function getProduct(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}

export const viscosities = [...new Set(products.map((p) => p.viscosity).filter((v): v is string => !!v))].sort(
  compareViscosity,
);

export const CATALOG_SOURCE = "EMKA Automotive 2026 (v1)";

/** Motorolier (personbil + lastbil). Regler for en bil handler om motorolie, så kun disse anbefales dér. */
export const engineOils = products.filter((p) => p.category === "pc-engine" || p.category === "hd-engine");
