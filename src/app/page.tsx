import Link from "next/link";
import { PlateForm } from "@/components/PlateForm";
import { ProductCard } from "@/components/ProductCard";
import { products } from "@/lib/catalog";

const FEATURED = ["Supersint LL FE SAE 0W20", "Superpower C-3 5W30", "Supersint FE 5W40", "Supersint LL-12 FE 0W30"];

export default function Home() {
  const featured = FEATURED.map((n) => products.find((p) => p.name === n)).filter((p) => !!p);
  const pc = products.filter((p) => p.category === "pc-engine").length;

  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_80%_0%,color-mix(in_oklab,var(--accent)_22%,transparent),transparent)]"
        />
        <div className="relative mx-auto flex max-w-6xl flex-col gap-8 px-5 py-20 sm:py-28">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">Tyske EMKA-smøremidler i Danmark</p>
          <h1 className="max-w-3xl text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
            Den rigtige motorolie til din bil. Ikke bare en, der passer nogenlunde.
          </h1>
          <p className="max-w-2xl text-lg text-muted">
            Skriv nummerpladen, så finder vi den EMKA-olie, der opfylder bilproducentens krav. Kender du specifikationen fra
            instruktionsbogen, kan du søge direkte på den.
          </p>
          <PlateForm />
          <p className="text-sm text-muted">
            Eller{" "}
            <Link href="/find#spec" className="text-foreground underline decoration-accent underline-offset-4">
              søg på specifikation
            </Link>{" "}
            (f.eks. VW 504 00, MB 229.51, BMW LL-04).
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-5 py-16 sm:grid-cols-3">
        {[
          ["1", "Nummerplade eller spec", "Vi slår bilen op, eller du søger på godkendelsen fra instruktionsbogen."],
          ["2", "Kun godkendte matches", "Vi viser kun olier, hvor kravet står i EMKAs eget datablad. Ingen gætterier."],
          ["3", "Bekræftet af os", "Er der tvivl, tjekker vi bilen manuelt og vender tilbage med den rigtige olie."],
        ].map(([n, t, d]) => (
          <div key={n} className="rounded-xl border border-line bg-surface p-6">
            <span className="font-mono text-sm text-accent">0{n}</span>
            <h2 className="mt-2 text-lg font-semibold">{t}</h2>
            <p className="mt-2 text-sm text-muted">{d}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Populære olier</h2>
            <p className="mt-1 text-muted">
              {pc} motorolier til personbiler og {products.length - pc} andre olier fra EMKAs katalog.
            </p>
          </div>
          <Link href="/produkter" className="text-sm text-accent hover:underline">
            Se hele sortimentet →
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      </section>
    </>
  );
}
