import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { engineOils, getProduct } from "@/lib/catalog";
import type { OilRule } from "@/lib/oil-rules";
import { searchBySpec, type Product } from "@/lib/spec";
import { describeVehicle, type Vehicle } from "@/lib/vehicle";

export function VehicleResult({ vehicle, rules }: { vehicle: Vehicle; rules: OilRule[] }) {
  const facts = [
    vehicle.fuel,
    vehicle.kw ? `${vehicle.kw} kW (${Math.round(vehicle.kw * 1.36)} hk)` : null,
    vehicle.ccm ? `${(vehicle.ccm / 1000).toFixed(1)} l` : null,
    vehicle.engine_code ? `motorkode ${vehicle.engine_code}` : null,
  ].filter(Boolean);

  // Anbefalet olie: den I har valgt i reglen, ellers alle olier med officiel godkendelse for kravet
  // Godkendte olier vises før "kan bruges"; "kan bruges" vises kun, hvis ingen er officielt godkendt.
  const recommended = new Map<string, { product: Product; why: string; level: "chosen" | "approval" | "compatible" }>();
  for (const r of rules) {
    const chosen = r.product_slug ? getProduct(r.product_slug) : undefined;
    if (chosen) {
      recommended.set(chosen.slug, { product: chosen, why: r.spec, level: "chosen" });
      continue;
    }
    const hits = searchBySpec(engineOils, r.spec);
    const approved = hits.filter((m) => m.level === "approval");
    for (const m of approved.length ? approved : hits)
      if (!recommended.has(m.product.slug)) recommended.set(m.product.slug, { product: m.product, why: m.matched, level: m.level });
  }

  return (
    <div className="mt-6 space-y-5">
      <div className="rounded-xl border border-line bg-background p-5">
        <p className="text-xs uppercase tracking-wider text-muted">{vehicle.kind}</p>
        <p className="mt-1 text-xl font-semibold">{describeVehicle(vehicle)}</p>
        <p className="mt-1 text-sm text-muted">{facts.join(" · ")}</p>
      </div>

      {rules.length > 0 ? (
        <div>
          <p className="font-semibold text-accent">
            ✓ Bekræftet af EMKA Danmark: kræver {rules.map((r) => r.spec).join(" eller ")}
          </p>
          {rules.some((r) => r.note) && <p className="mt-1 text-sm text-muted">{rules.map((r) => r.note).filter(Boolean).join(" ")}</p>}
          {recommended.size > 0 ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[...recommended.values()].map(({ product, why, level }) => (
                <ProductCard
                  key={product.slug}
                  product={product}
                  note={
                    level === "compatible" ? (
                      <span className="text-muted">Kan bruges hvor der kræves {why} (iflg. EMKA)</span>
                    ) : (
                      <span className="text-accent">{level === "chosen" ? "Vores anbefaling" : "Officielt godkendt"}: {why}</span>
                    )
                  }
                />
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm">
              Ingen EMKA-motorolie nævner kravet i sit datablad.{" "}
              <a href="#hjaelp" className="text-accent hover:underline">Spørg os</a>, så finder vi et alternativ.
            </p>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-accent/40 bg-accent/10 p-4 text-sm">
          <p className="font-semibold">Vi har ikke bekræftet olien til denne motor endnu.</p>
          <p className="mt-1 text-muted">
            Vi gætter ikke. Send formularen herunder, så tjekker vi producentens krav for netop din bil og vender tilbage
            med den rigtige olie. Kender du kravet fra instruktionsbogen, kan du også{" "}
            <Link href="#spec" className="text-foreground underline decoration-accent underline-offset-4">
              søge på det
            </Link>
            .
          </p>
        </div>
      )}
    </div>
  );
}
