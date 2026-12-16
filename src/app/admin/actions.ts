"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { adminConfigured, clientIp, endSession, requireAdmin, startSession } from "@/lib/auth";
import { engineOils } from "@/lib/catalog";
import { getDb } from "@/lib/db";
import { validateRule, type RuleInput } from "@/lib/oil-rules";
import { rateLimiter, safeEqual } from "@/lib/session";

export type FormState = { ok?: boolean; error?: string; values?: Record<string, string> };

const loginLimit = rateLimiter(10, 15 * 60_000);

export async function login(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!adminConfigured()) return { error: "Admin er ikke sat op (ADMIN_PASSWORD mangler på serveren)." };
  if (!loginLimit(await clientIp())) return { error: "For mange forsøg. Vent 15 minutter." };
  const pw = String(fd.get("password") ?? "");
  if (!safeEqual(pw, process.env.ADMIN_PASSWORD!)) return { error: "Forkert adgangskode." };
  await startSession();
  redirect("/admin");
}

export async function logout(): Promise<void> {
  await endSession();
  redirect("/admin/login");
}

const RULE_FIELDS: (keyof RuleInput)[] = ["make", "model", "variant", "engine_code", "fuel", "year_from", "year_to", "spec", "product_slug", "note"];

/** Opretter en bekræftet regel. Er den lavet ud fra en forespørgsel, markeres den som besvaret. */
export async function createRule(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const values = Object.fromEntries(RULE_FIELDS.map((k) => [k, String(fd.get(k) ?? "")])) as RuleInput;
  const res = validateRule(values, engineOils);
  if ("error" in res) return { error: res.error, values };
  const r = res.rule;
  const db = await getDb();
  const [{ id }] = await db.query<{ id: string }>(
    `insert into oil_rules (make, model, variant, engine_code, fuel, year_from, year_to, spec, product_slug, note, created_by)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'admin') returning id`,
    [r.make, r.model, r.variant, r.engine_code, r.fuel, r.year_from, r.year_to, r.spec, r.product_slug, r.note],
  );
  const requestId = String(fd.get("request_id") ?? "");
  if (/^[0-9a-f-]{36}$/i.test(requestId)) {
    await db.query(
      `update oil_requests set status = 'answered', answer_rule_id = $2, answered_at = now() where id = $1`,
      [requestId, id],
    );
    revalidatePath(`/admin/forespoergsel/${requestId}`);
  }
  revalidatePath("/admin");
  revalidatePath("/admin/regler");
  return { ok: true };
}

export async function deleteRule(fd: FormData): Promise<void> {
  await requireAdmin();
  const id = Number(fd.get("id"));
  if (!Number.isInteger(id)) return;
  const db = await getDb();
  await db.query(`update oil_requests set answer_rule_id = null where answer_rule_id = $1`, [id]);
  await db.query(`delete from oil_rules where id = $1`, [id]);
  revalidatePath("/admin/regler");
}

export async function setRequestStatus(fd: FormData): Promise<void> {
  await requireAdmin();
  const id = String(fd.get("id") ?? "");
  const status = String(fd.get("status") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id) || !["new", "answered", "closed"].includes(status)) return;
  const db = await getDb();
  await db.query(`update oil_requests set status = $2 where id = $1`, [id, status]);
  revalidatePath("/admin");
  revalidatePath(`/admin/forespoergsel/${id}`);
}
