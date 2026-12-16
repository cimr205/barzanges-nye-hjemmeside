import { requireAdmin } from "@/lib/auth";
import { getProduct } from "@/lib/catalog";
import { getDb } from "@/lib/db";
import type { OilRule } from "@/lib/oil-rules";
import { deleteRule } from "../actions";
import { AdminSuspense, fmtDate } from "../shared";

export default function RulesPage() {
  return (
    <AdminSuspense>
      <Rules />
    </AdminSuspense>
  );
}

async function Rules() {
  await requireAdmin();
  const db = await getDb();
  const rules = await db.query<OilRule & { created_at: Date }>(
    `select id::int as id, make, model, variant, engine_code, fuel, year_from, year_to, spec, product_slug, note, created_at
       from oil_rules order by make, model nulls first, engine_code nulls first, created_at desc`,
  );
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Bekræftede regler ({rules.length})</h1>
      {rules.length === 0 ? (
        <p className="text-muted">Ingen regler endnu. De oprettes, når I besvarer forespørgsler eller slår biler op.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-2 text-muted">
              <tr>
                {["Gælder for", "Motorkode", "Årgang", "Krav", "Olie", "Oprettet", ""].map((h) => (
                  <th key={h} className="px-4 py-2.5 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rules.map((r) => (
                <tr key={r.id} className="border-t border-line">
                  <td className="px-4 py-2.5">{[r.make, r.model, r.variant, r.fuel].filter(Boolean).join(" · ")}</td>
                  <td className="px-4 py-2.5 font-mono">{r.engine_code ?? "–"}</td>
                  <td className="px-4 py-2.5">{r.year_from || r.year_to ? `${r.year_from ?? ""}–${r.year_to ?? ""}` : "alle"}</td>
                  <td className="px-4 py-2.5 font-mono">{r.spec}</td>
                  <td className="px-4 py-2.5">{r.product_slug ? (getProduct(r.product_slug)?.name ?? r.product_slug) : "alle godkendte"}</td>
                  <td className="px-4 py-2.5 whitespace-nowrap">{fmtDate(r.created_at)}</td>
                  <td className="px-4 py-2.5">
                    <form action={deleteRule}>
                      <input type="hidden" name="id" value={r.id} />
                      <button className="text-red-400 hover:underline">Slet</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
