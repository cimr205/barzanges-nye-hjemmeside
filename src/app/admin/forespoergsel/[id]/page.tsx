import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getRequest } from "@/lib/requests";
import { formatPlate } from "@/lib/spec";
import { rulesFor } from "@/lib/vehicle";
import { setRequestStatus } from "../../actions";
import { RuleForm } from "../../RuleForm";
import { AdminSuspense, fmtDate, ruleDefaultsFromVehicle, slimCatalog, VehicleFacts } from "../../shared";

export default function RequestPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <AdminSuspense>
      <RequestDetail params={params} />
    </AdminSuspense>
  );
}

async function RequestDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const r = await getRequest((await params).id);
  if (!r) notFound();
  const existing = r.vehicle ? await rulesFor(r.vehicle) : [];
  const defaults = r.vehicle
    ? { ...ruleDefaultsFromVehicle(r.vehicle), spec: r.spec ?? undefined }
    : { make: r.make ?? "", model: r.model ?? "", fuel: r.fuel ?? "", year_from: r.year ?? "", year_to: r.year ?? "", spec: r.spec ?? undefined };

  return (
    <div className="space-y-8">
      <Link href="/admin" className="text-sm text-muted hover:text-foreground">← Alle forespørgsler</Link>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">
          {r.plate ? <span className="font-mono">{formatPlate(r.plate)}</span> : "Forespørgsel"}
        </h1>
        <form action={setRequestStatus} className="flex items-center gap-2 text-sm">
          <input type="hidden" name="id" value={r.id} />
          <select name="status" defaultValue={r.status} className="rounded-lg border border-line bg-surface px-3 py-1.5">
            <option value="new">Ny</option>
            <option value="answered">Besvaret</option>
            <option value="closed">Lukket</option>
          </select>
          <button className="rounded-lg border border-line px-3 py-1.5 hover:border-accent">Gem status</button>
        </form>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-line bg-surface p-5">
          <h2 className="mb-3 font-semibold">Kunde</h2>
          <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1.5 text-sm">
            <dt className="text-muted">Navn</dt><dd>{r.name}</dd>
            {r.phone && (<><dt className="text-muted">Telefon</dt><dd><a href={`tel:${r.phone}`} className="text-accent">{r.phone}</a></dd></>)}
            {r.email && (<><dt className="text-muted">E-mail</dt><dd><a href={`mailto:${r.email}`} className="text-accent">{r.email}</a></dd></>)}
            {r.spec && (<><dt className="text-muted">Kundens spec</dt><dd className="font-mono">{r.spec}</dd></>)}
            <dt className="text-muted">Modtaget</dt><dd>{fmtDate(r.created_at)}</dd>
          </dl>
          {r.message && <p className="mt-4 whitespace-pre-wrap rounded-lg bg-background p-3 text-sm">{r.message}</p>}
        </section>
        <section className="rounded-xl border border-line bg-surface p-5">
          <h2 className="mb-3 font-semibold">Bil</h2>
          {r.vehicle ? (
            <VehicleFacts v={r.vehicle} />
          ) : (
            <p className="text-sm text-muted">
              Ikke fundet i registret. Kunden skrev: {[r.make, r.model, r.year, r.fuel].filter(Boolean).join(", ") || "intet"}.
            </p>
          )}
        </section>
      </div>

      {existing.length > 0 && (
        <section className="rounded-xl border border-accent/40 bg-accent/10 p-5 text-sm">
          <p className="font-semibold">Der findes allerede en regel for denne bil: {existing.map((e) => e.spec).join(", ")}</p>
          <p className="mt-1 text-muted">Kunden ser allerede svaret på sitet. Opret kun en ny regel, hvis den gamle er forkert.</p>
        </section>
      )}

      <section className="rounded-xl border border-line bg-surface p-5">
        <h2 className="mb-1 font-semibold">Bekræft olien</h2>
        <p className="mb-5 text-sm text-muted">
          Find producentens krav (instruktionsbog, serviceinfo eller forhandler), og gem det som regel. Gæt ikke: er du i tvivl,
          så kontakt kunden.
        </p>
        <RuleForm defaults={defaults} requestId={r.id} catalog={slimCatalog} />
      </section>
    </div>
  );
}
