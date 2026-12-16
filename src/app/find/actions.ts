"use server";

import { randomUUID } from "node:crypto";
import { clientIp } from "@/lib/auth";
import { saveRequest } from "@/lib/requests";
import { readFields, validateRequest } from "@/lib/request-validation";
import { rateLimiter } from "@/lib/session";
import { lookupPlate } from "@/lib/vehicle";

export type RequestState = { ok: boolean; error?: string; fields?: Record<string, string> };

const limit = rateLimiter(5, 10 * 60_000); // 5 forespørgsler pr. 10 min pr. IP

export async function submitOilRequest(_prev: RequestState, fd: FormData): Promise<RequestState> {
  // Honeypot mod bots: feltet er skjult for mennesker
  if (String(fd.get("website") ?? "")) return { ok: true };

  const fields = readFields((k) => fd.get(k));
  const result = validateRequest(fields);
  if ("error" in result) return { ok: false, error: result.error, fields };
  if (!limit(await clientIp())) return { ok: false, error: "Du har sendt mange forespørgsler. Prøv igen om lidt.", fields };

  // Bilen slås op igen på serveren – vi stoler ikke på data fra browseren
  const lookup = result.plate ? await lookupPlate(result.plate) : null;
  const vehicle = lookup?.status === "found" ? lookup.vehicle : null;

  try {
    await saveRequest(randomUUID(), fields, result.plate, vehicle);
  } catch (e) {
    console.error("Kunne ikke gemme forespørgsel", e);
    return { ok: false, error: "Noget gik galt. Prøv igen om lidt, eller ring til os.", fields };
  }
  return { ok: true };
}
