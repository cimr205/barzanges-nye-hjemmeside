import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { products, viscosities } from "@/lib/catalog";
import { CATEGORY_LABEL, filterProducts, type Category } from "@/lib/spec";

export const metadata: Metadata = {
  title: "Produkter",
  description: "EMKAs motorolie, automatgearolie og gearolie til personbiler, varevogne og lastbiler.",
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

type SP = Promise<{ [key: string]: string | string[] | undefined }>;

// searchParams er runtime-data: indholdet streames inde i <Suspense>, så resten af siden kan prærenderes.
export default function ProductsPage({ searchParams }: { searchParams: SP }) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-5xl px-5 py-12 text-muted">Indlæser…</div>}>
      <ProductsPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ProductsPageContent({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = one(sp.q).slice(0, 80);
  const viscosity = viscosities.includes(one(sp.v)) ? one(sp.v) : "";
  const category = one(sp.k) in CATEGORY_LABEL ? (one(sp.k) as Category) : "";
  const list = filterProducts(products, { q, viscosity, category });

  const href = (patch: Record<string, string>) => {
    const p = new URLSearchParams({ q, v: viscosity, k: category, ...patch });
    for (const [k, val] of [...p]) if (!val) p.delete(k);
    const s = p.toString();
    return s ? `/produkter?${s}` : "/produkter";
  };
  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1 text-sm transition ${active ? "border-accent bg-accent text-accent-ink" : "border-line text-muted hover:text-foreground"}`;

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Produkter</h1>
      <p className="mt-2 text-muted">Søg på navn, viskositet eller specifikation.</p>

      <form action="/produkter" className="mt-6 flex max-w-xl gap-2">
        {viscosity && <input type="hidden" name="v" value={viscosity} />}
        {category && <input type="hidden" name="k" value={category} />}
        <input
          name="q"
          defaultValue={q}
          placeholder="f.eks. VW 504 00 eller C3"
          className="flex-1 rounded-lg border border-line bg-surface px-4 py-2.5 outline-none focus:border-accent"
        />
        <button className="rounded-lg bg-accent px-5 font-semibold text-accent-ink">Søg</button>
      </form>

      <div className="mt-6 flex flex-wrap gap-2">
        <Link href={href({ k: "" })} className={chip(!category)}>
          Alle
        </Link>
        {(Object.keys(CATEGORY_LABEL) as Category[]).map((k) => (
          <Link key={k} href={href({ k })} className={chip(category === k)}>
            {CATEGORY_LABEL[k]}
          </Link>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href={href({ v: "" })} className={chip(!viscosity)}>
          Alle viskositeter
        </Link>
        {viscosities.map((v) => (
          <Link key={v} href={href({ v })} className={`${chip(viscosity === v)} font-mono`}>
            {v}
          </Link>
        ))}
      </div>

      <p className="mt-8 text-sm text-muted">{list.length} produkter</p>
      {list.length ? (
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      ) : (
        <div className="mt-3 rounded-xl border border-line bg-surface p-8 text-center">
          <p>Ingen olier matcher din søgning.</p>
          <Link href="/find#hjaelp" className="mt-2 inline-block text-accent hover:underline">
            Spørg os i stedet →
          </Link>
        </div>
      )}
    </div>
  );
}
