import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { listRequests } from "@/lib/requests";
import { formatPlate } from "@/lib/spec";
import { describeVehicle } from "@/lib/vehicle";
import { logout } from "./actions";
import { AdminSuspense, fmtDate } from "./shared";

type SP = Promise<{ [key: string]: string | string[] | undefined }>;
const STATUS: Record<string, string> = { new: "Ny", answered: "Besvaret", closed: "Lukket" };

export default function AdminHome({ searchParams }: { searchParams: SP }) {
  return (
    <AdminSuspense>
      <Dashboard searchParams={searchParams} />
    </AdminSuspense>
  );
}

async function Dashboard({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = typeof sp.status === "string" && sp.status in STATUS ? sp.status : sp.status === "alle" ? null : "new";
  const db = await getDb();
  const [reqs, [imp], [counts]] = await Promise.all([
    listRequests(status),
    db.query<{ source_file: string; finished_at: Date | null; status: string; vehicles: string; error: string | null }>(
      `select source_file, finished_at, status, vehicles, error from dmr_imports order by id desc limit 1`,
    ),
    db.query<{ vehicles: number; rules: number; open: number }>(
      `select (select count(*)::int from vehicles) as vehicles, (select count(*)::int from oil_rules) as rules,
              (select count(*)::int from oil_requests where status = 'new') as open`,
    ),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="text-2xl font-bold">Forespørgsler</h1>
        <form action={logout}><button className="text-sm text-muted hover:text-foreground">Log ud</button></form>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Nye forespørgsler" value={counts.open} />
        <Stat label="Bekræftede regler" value={counts.rules} />
        <Stat
          label="Køretøjer i registret"
          value={counts.vehicles.toLocaleString("da-DK")}
          sub={
            imp
              ? imp.status === "done"
                ? `Opdateret ${fmtDate(imp.finished_at)}`
                : imp.status === "running"
                  ? "Import kører nu…"
                  : `Seneste import fejlede: ${imp.error ?? ""}`
              : "Ingen import endnu"
          }
          warn={!imp || imp.status === "failed"}
        />
      </div>

      <div className="flex gap-2 text-sm">
        {[["new", "Nye"], ["answered", "Besvarede"], ["closed", "Lukkede"], ["alle", "Alle"]].map(([k, l]) => (
          <Link
            key={k}
            href={`/admin?status=${k}`}
            className={`rounded-full border px-3 py-1 ${(status ?? "alle") === k ? "border-accent bg-accent text-accent-ink" : "border-line text-muted"}`}
          >
            {l}
          </Link>
        ))}
      </div>

      {reqs.length === 0 ? (
        <p className="text-muted">Ingen forespørgsler her.</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-2 text-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">Modtaget</th>
                <th className="px-4 py-2.5 font-medium">Bil</th>
                <th className="px-4 py-2.5 font-medium">Kunde</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {reqs.map((r) => (
                <tr key={r.id} className="border-t border-line hover:bg-surface">
                  <td className="px-4 py-2.5 whitespace-nowrap">{fmtDate(r.created_at)}</td>
                  <td className="px-4 py-2.5">
                    <Link href={`/admin/forespoergsel/${r.id}`} className="hover:text-accent">
                      {r.plate && <span className="mr-2 font-mono">{formatPlate(r.plate)}</span>}
                      {r.vehicle ? describeVehicle(r.vehicle) : [r.make, r.model, r.year].filter(Boolean).join(" ")}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5">{r.name}</td>
                  <td className="px-4 py-2.5">{STATUS[r.status]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, sub, warn }: { label: string; value: string | number; sub?: string; warn?: boolean }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold">{value}</p>
      {sub && <p className={`mt-1 text-xs ${warn ? "text-red-400" : "text-muted"}`}>{sub}</p>}
    </div>
  );
}
