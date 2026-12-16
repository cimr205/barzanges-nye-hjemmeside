import "server-only";
import { getDb } from "./db";
import { notifyNewRequest } from "./notify";
import type { RequestFields } from "./request-validation";
import type { Vehicle } from "./vehicle";

export type OilRequestRow = RequestFields & {
  id: string;
  created_at: Date | string;
  status: "new" | "answered" | "closed";
  vehicle: Vehicle | null;
  answer_rule_id: number | null;
  answered_at: Date | string | null;
};

export async function saveRequest(id: string, f: RequestFields, plate: string | null, vehicle: Vehicle | null): Promise<void> {
  const db = await getDb();
  await db.query(
    `insert into oil_requests (id, plate, make, model, year, fuel, spec, name, email, phone, message, vehicle)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::text::jsonb)`,
    [id, plate, f.make || vehicle?.make || null, f.model || vehicle?.model || null, f.year || null, f.fuel || vehicle?.fuel || null,
      f.spec || null, f.name, f.email || null, f.phone || null, f.message || null, vehicle ? JSON.stringify(vehicle) : null],
  );
  const car = vehicle ? `${vehicle.make} ${vehicle.model} ${vehicle.variant ?? ""} (motor ${vehicle.engine_code ?? "ukendt"})` : `${f.make} ${f.model} ${f.year}`;
  const base = process.env.SITE_URL ?? "";
  await notifyNewRequest(`Ny olieforespørgsel: ${plate ?? car}`, [
    `Bil: ${car}`,
    plate ? `Nummerplade: ${plate}` : "",
    f.spec ? `Specifikation: ${f.spec}` : "",
    `Navn: ${f.name}`,
    f.phone ? `Telefon: ${f.phone}` : "",
    f.email ? `E-mail: ${f.email}` : "",
    f.message ? `\n${f.message}` : "",
    base ? `\nSvar her: ${base}/admin/forespoergsel/${id}` : "",
  ].filter(Boolean));
}

export async function listRequests(status: string | null): Promise<OilRequestRow[]> {
  const db = await getDb();
  return status
    ? db.query<OilRequestRow>(`select * from oil_requests where status = $1 order by created_at desc limit 200`, [status])
    : db.query<OilRequestRow>(`select * from oil_requests order by created_at desc limit 200`);
}

export async function getRequest(id: string): Promise<OilRequestRow | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = await getDb();
  const rows = await db.query<OilRequestRow>(`select * from oil_requests where id = $1`, [id]);
  return rows[0] ?? null;
}
