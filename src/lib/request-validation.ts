import { normalizePlate } from "./spec.ts";

export type RequestFields = {
  plate: string; make: string; model: string; year: string; fuel: string;
  spec: string; name: string; email: string; phone: string; message: string;
};

const LIMITS: Record<keyof RequestFields, number> = {
  plate: 10, make: 60, model: 80, year: 4, fuel: 20, spec: 120, name: 100, email: 200, phone: 30, message: 1000,
};

export function readFields(get: (k: string) => unknown): RequestFields {
  const out = {} as RequestFields;
  for (const k of Object.keys(LIMITS) as (keyof RequestFields)[]) {
    out[k] = String(get(k) ?? "").trim().slice(0, LIMITS[k]);
  }
  return out;
}

/** Returnerer en fejltekst på dansk, eller null hvis forespørgslen er gyldig. */
export function validateRequest(f: RequestFields): { error: string } | { plate: string | null } {
  if (!f.name) return { error: "Skriv dit navn." };
  if (!f.email && !f.phone) return { error: "Skriv e-mail eller telefonnummer, så vi kan svare dig." };
  if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return { error: "E-mailadressen ser forkert ud." };
  if (f.phone && !/^[+\d\s()-]{8,}$/.test(f.phone)) return { error: "Telefonnummeret ser forkert ud." };
  const plate = f.plate ? normalizePlate(f.plate) : null;
  if (f.plate && !plate) return { error: "Nummerpladen ser forkert ud." };
  if (!plate && !(f.make && f.model)) return { error: "Skriv nummerplade eller bilens mærke og model." };
  if (f.year && !/^(19|20)\d{2}$/.test(f.year)) return { error: "Årgang skal være fire cifre, f.eks. 2018." };
  return { plate };
}
