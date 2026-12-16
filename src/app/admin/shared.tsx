import { Suspense } from "react";
import { engineOils } from "@/lib/catalog";
import type { Vehicle } from "@/lib/vehicle";
import { describeVehicle } from "@/lib/vehicle";
import type { RuleDefaults } from "./RuleForm";

/** Admin-indhold læser cookies (runtime-data) og skal derfor ligge i <Suspense>. */
export function AdminSuspense({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<p className="text-muted">Indlæser…</p>}>{children}</Suspense>;
}

/** Slank katalog (kun motorolier, uden beskrivelser) til regel-formularen. */
export const slimCatalog = engineOils.map(({ slug, name, approvals, specs, viscosity, category }) => ({
  slug, name, approvals, specs, viscosity, category,
}));

export function ruleDefaultsFromVehicle(v: Vehicle): RuleDefaults {
  const year = v.model_year ?? (v.first_registration ? Number(String(v.first_registration).slice(0, 4)) : undefined);
  return {
    make: v.make,
    model: v.model,
    engine_code: v.engine_code ?? undefined,
    // Uden motorkode er variant + brændstof + årgang det næstbedste
    variant: v.engine_code ? undefined : (v.variant ?? undefined),
    fuel: v.fuel ?? undefined,
    year_from: v.engine_code || !year ? undefined : String(year),
    year_to: v.engine_code || !year ? undefined : String(year),
  };
}

export function VehicleFacts({ v }: { v: Vehicle }) {
  const rows: [string, string | number | null][] = [
    ["Køretøj", describeVehicle(v)],
    ["Art", v.kind],
    ["Motorkode", v.engine_code],
    ["Brændstof", v.fuel],
    ["Effekt", v.kw ? `${v.kw} kW` : null],
    ["Slagvolumen", v.ccm ? `${v.ccm} ccm` : null],
    ["Modelår", v.model_year],
    ["1. registrering", v.first_registration ? String(v.first_registration).slice(0, 10) : null],
    ["Typebetegnelse", v.type_name],
  ];
  return (
    <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1.5 text-sm">
      {rows.filter(([, x]) => x !== null && x !== "").map(([k, x]) => (
        <div key={k} className="contents">
          <dt className="text-muted">{k}</dt>
          <dd className="font-mono">{x}</dd>
        </div>
      ))}
    </dl>
  );
}

export const fmtDate = (d: Date | string | null) =>
  d ? new Date(d).toLocaleString("da-DK", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Copenhagen" }) : "";
