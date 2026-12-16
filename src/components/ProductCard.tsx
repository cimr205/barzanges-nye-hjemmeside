import Link from "next/link";
import { CATEGORY_LABEL, type Product } from "@/lib/spec";

export function ProductCard({ product, note }: { product: Product; note?: React.ReactNode }) {
  return (
    <Link
      href={`/produkter/${product.slug}`}
      className="group flex flex-col gap-3 rounded-xl border border-line bg-surface p-5 transition hover:border-accent/60 hover:bg-surface-2"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs uppercase tracking-wider text-muted">{CATEGORY_LABEL[product.category]}</span>
        {product.viscosity && (
          <span className="rounded-md bg-accent/15 px-2 py-0.5 font-mono text-sm font-semibold text-accent">
            {product.viscosity}
          </span>
        )}
      </div>
      <h3 className="text-lg font-semibold leading-snug group-hover:text-accent">{product.name}</h3>
      {product.tagline && <p className="text-sm text-muted">{product.tagline}</p>}
      {note && <div className="mt-auto text-sm">{note}</div>}
    </Link>
  );
}
