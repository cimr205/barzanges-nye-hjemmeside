import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { PlateForm } from "@/components/PlateForm";
import { ProductCard } from "@/components/ProductCard";
import { products } from "@/lib/catalog";
import { formatPlate, normalizePlate, searchBySpec } from "@/lib/spec";
import { clientIp } from "@/lib/auth";
import { rateLimiter } from "@/lib/session";
import { lookupPlate } from "@/lib/vehicle";
import { RequestForm } from "./RequestForm";
import { VehicleResult } from "./VehicleResult";

// Max 30 nummerpladeopslag pr. 10 min pr. IP, så registret ikke kan høstes via sitet
const limit = rateLimiter(30, 10 * 60_000);
const lookupAllowed = async () => limit(await clientIp());

export const metadata: Metadata = {
  title: "Find olie",
  description: "Find den rigtige EMKA-motorolie ud fra nummerplade eller bilproducentens specifikation.",
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

type SP = Promise<{ [key: string]: string | string[] | undefined }>;

// searchParams er runtime-data: indholdet streames inde i <Suspense>, så resten af siden kan prærenderes.
export default function FindPage({ searchParams }: { searchParams: SP }) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-5xl px-5 py-12 text-muted">Indlæser…</div>}>
      <FindPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function FindPageContent({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const rawPlate = one(sp.plate).slice(0, 12);
  const plate = rawPlate ? normalizePlate(rawPlate) : null;
  const spec = one(sp.spec).slice(0, 60).trim();
  const oil = one(sp.olie).slice(0, 80);

  // Opslag sker kun ved rigtige besøg (ikke ved prefetch af links), så rate limit og database ikke belastes
  if (plate) await connection();
  const lookup = plate ? ((await lookupAllowed()) ? await lookupPlate(plate) : ({ status: "rate_limited" } as const)) : null;
  const matches = spec ? searchBySpec(products, spec) : [];

  return (
    <div className="mx-auto max-w-5xl px-5 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Find den rigtige olie</h1>

      {/* Nummerplade */}
      <section className="mt-8 rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <h2 className="text-lg font-semibold">Søg på nummerplade</h2>
        <div className="mt-4">
          <PlateForm defaultValue={plate ? formatPlate(plate) : rawPlate} size="md" />
        </div>
        {rawPlate && !plate && <p className="mt-4 text-red-400">Nummerpladen ser forkert ud. Prøv igen, f.eks. AB 12 345.</p>}
        {lookup?.status === "rate_limited" && (
          <p className="mt-4 text-red-400">Du har lavet mange opslag på kort tid. Vent lidt og prøv igen.</p>
        )}
        {lookup?.status === "found" && <VehicleResult vehicle={lookup.vehicle} rules={lookup.rules} />}
        {lookup && (lookup.status === "not_found" || lookup.status === "unavailable") && (
          <div className="mt-5 rounded-xl border border-accent/40 bg-accent/10 p-4 text-sm">
            <p className="font-semibold">
              {lookup.status === "not_found"
                ? `Vi kunne ikke finde ${formatPlate(plate!)} blandt de registrerede køretøjer.`
                : `Nummerpladeopslaget er ikke tilgængeligt lige nu. Vi tjekker ${formatPlate(plate!)} manuelt.`}
            </p>
            <p className="mt-1 text-muted">
              Udfyld formularen nedenfor, så finder vi den olie, der er godkendt til netop din bil, og vender tilbage. Har du
              instruktionsbogen ved hånden, kan du også søge på specifikationen her under.
            </p>
          </div>
        )}
      </section>

      {/* Specifikation */}
      <section id="spec" className="mt-6 scroll-mt-24 rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <h2 className="text-lg font-semibold">Søg på specifikation</h2>
        <p className="mt-1 text-sm text-muted">
          Står i instruktionsbogen under &quot;motorolie&quot;, f.eks. <span className="font-mono">VW 504 00</span>,{" "}
          <span className="font-mono">MB 229.51</span>, <span className="font-mono">BMW LL-04</span> eller{" "}
          <span className="font-mono">ACEA C3</span>.
        </p>
        <form action="/find#spec" className="mt-4 flex max-w-xl gap-2">
          {plate && <input type="hidden" name="plate" value={plate} />}
          <input
            name="spec"
            defaultValue={spec}
            required
            minLength={3}
            placeholder="f.eks. VW 504 00"
            className="flex-1 rounded-lg border border-line bg-background px-4 py-2.5 font-mono outline-none focus:border-accent"
          />
          <button className="rounded-lg bg-accent px-5 font-semibold text-accent-ink">Søg</button>
        </form>

        {spec && (
          <div className="mt-6">
            {matches.length ? (
              <>
                <p className="text-sm text-muted">
                  {matches.length} olie{matches.length === 1 ? "" : "r"} nævner <span className="font-mono">{spec}</span> i
                  EMKAs datablad.
                </p>
                <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {matches.map((m) => (
                    <ProductCard
                      key={m.product.slug}
                      product={m.product}
                      note={
                        m.level === "approval" ? (
                          <span className="text-accent">✓ Officielt godkendt: {m.matched}</span>
                        ) : (
                          <span className="text-muted">Kan bruges hvor der kræves: {m.matched}</span>
                        )
                      }
                    />
                  ))}
                </div>
                <p className="mt-4 text-xs text-muted">
                  &quot;Officielt godkendt&quot; betyder, at bilproducenten har godkendt olien. &quot;Kan bruges&quot; betyder, at
                  EMKA oplyser, at olien opfylder kravet. Er du i tvivl, så spørg os.
                </p>
              </>
            ) : (
              <p className="text-sm">
                Ingen EMKA-olie i kataloget nævner <span className="font-mono">{spec}</span>. Tjek stavemåden, eller{" "}
                <a href="#hjaelp" className="text-accent hover:underline">
                  spørg os
                </a>
                .
              </p>
            )}
          </div>
        )}
      </section>

      {/* Forespørgsel */}
      <section id="hjaelp" className="mt-6 scroll-mt-24 rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <h2 className="text-lg font-semibold">Få hjælp af os</h2>
        <p className="mt-1 text-sm text-muted">
          Vi finder den rigtige olie til din bil og vender tilbage hurtigst muligt.
        </p>
        <RequestForm plate={plate ?? ""} spec={spec} oil={oil} hasVehicle={lookup?.status === "found"} />
      </section>

      <p className="mt-8 text-center text-sm text-muted">
        Vil du bare se sortimentet?{" "}
        <Link href="/produkter" className="text-accent hover:underline">
          Alle motorolier →
        </Link>
      </p>
    </div>
  );
}
