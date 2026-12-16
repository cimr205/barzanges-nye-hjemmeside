import { requireAdmin } from "@/lib/auth";
import { formatPlate, normalizePlate } from "@/lib/spec";
import { lookupPlate } from "@/lib/vehicle";
import { RuleForm } from "../RuleForm";
import { AdminSuspense, ruleDefaultsFromVehicle, slimCatalog, VehicleFacts } from "../shared";

type SP = Promise<{ [key: string]: string | string[] | undefined }>;

export default function AdminVehiclePage({ searchParams }: { searchParams: SP }) {
  return (
    <AdminSuspense>
      <Content searchParams={searchParams} />
    </AdminSuspense>
  );
}

async function Content({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const raw = (await searchParams).plate;
  const plate = typeof raw === "string" ? normalizePlate(raw) : null;
  const res = plate ? await lookupPlate(plate) : null;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Slå bil op og opret regel</h1>
      <p className="text-sm text-muted">Brug det til at bekræfte olie til almindelige biler på forhånd, så kunderne får svar med det samme.</p>
      <form className="flex max-w-md gap-2">
        <input
          name="plate"
          defaultValue={plate ? formatPlate(plate) : ""}
          placeholder="AB 12 345"
          className="flex-1 rounded-lg border border-line bg-surface px-3 py-2 font-mono uppercase outline-none focus:border-accent"
        />
        <button className="rounded-lg bg-accent px-4 font-semibold text-accent-ink">Slå op</button>
      </form>
      {res?.status === "not_found" && <p>Ikke fundet blandt registrerede køretøjer.</p>}
      {res?.status === "unavailable" && <p className="text-red-400">Registret er ikke importeret endnu.</p>}
      {res?.status === "found" && (
        <>
          <section className="rounded-xl border border-line bg-surface p-5">
            <VehicleFacts v={res.vehicle} />
            {res.rules.length > 0 && (
              <p className="mt-4 text-sm text-accent">Har allerede regel: {res.rules.map((r) => r.spec).join(", ")}</p>
            )}
          </section>
          <section className="rounded-xl border border-line bg-surface p-5">
            <RuleForm defaults={ruleDefaultsFromVehicle(res.vehicle)} catalog={slimCatalog} />
          </section>
        </>
      )}
    </div>
  );
}
