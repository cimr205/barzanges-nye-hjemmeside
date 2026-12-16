import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CATALOG_SOURCE, getProduct, products } from "@/lib/catalog";
import { CATEGORY_LABEL } from "@/lib/spec";

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = getProduct((await params).slug);
  return p ? { title: p.name, description: p.tagline ?? p.description.slice(0, 150) } : {};
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const product = getProduct((await params).slug);
  if (!product) notFound();

  return (
    <div className="mx-auto max-w-4xl px-5 py-12">
      <Link href="/produkter" className="text-sm text-muted hover:text-foreground">
        ← Alle olier
      </Link>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <span className="text-xs uppercase tracking-wider text-muted">{CATEGORY_LABEL[product.category]}</span>
        {product.viscosity && (
          <span className="rounded-md bg-accent/15 px-2 py-0.5 font-mono text-sm font-semibold text-accent">
            SAE {product.viscosity}
          </span>
        )}
      </div>
      <h1 className="mt-3 text-4xl font-bold tracking-tight">{product.name}</h1>
      {product.tagline && <p className="mt-3 text-lg text-muted">{product.tagline}</p>}

      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">Beskrivelse (fra EMKA, engelsk)</h2>
        <p lang="en" className="mt-2 leading-relaxed">
          {product.description}
        </p>
      </section>

      {product.approvals.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">Producentgodkendelser</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {product.approvals.map((a) => (
              <li key={a} className="rounded-md border border-accent/50 bg-accent/10 px-2.5 py-1 font-mono text-sm">
                {a}
              </li>
            ))}
          </ul>
        </section>
      )}

      {product.specs.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">Kan bruges hvor der kræves</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {product.specs.map((s) => (
              <li key={s} className="rounded-md border border-line bg-surface px-2.5 py-1 font-mono text-sm">
                {s}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">Størrelser</h2>
        <div className="mt-3 overflow-hidden rounded-xl border border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-2 text-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">Størrelse</th>
                <th className="px-4 py-2.5 font-medium">Varenr.</th>
                <th className="px-4 py-2.5 font-medium">Pr. kolli</th>
              </tr>
            </thead>
            <tbody>
              {product.variants.map((v) => (
                <tr key={v.artNo} className="border-t border-line">
                  <td className="px-4 py-2.5">{v.size}</td>
                  <td className="px-4 py-2.5 font-mono">{v.artNo}</td>
                  <td className="px-4 py-2.5">{v.pu}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-10 flex flex-col gap-3 rounded-xl border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
        <p>Vil du bestille, eller er du i tvivl om olien passer til din bil?</p>
        <Link
          href={`/find?olie=${encodeURIComponent(product.name)}#hjaelp`}
          className="rounded-lg bg-accent px-5 py-2.5 text-center font-semibold text-accent-ink hover:brightness-110"
        >
          Kontakt os
        </Link>
      </div>
      <p className="mt-6 text-xs text-muted">
        Kilde: {CATALOG_SOURCE}, side {product.page}. Følg altid bilproducentens anvisninger.
      </p>
    </div>
  );
}
