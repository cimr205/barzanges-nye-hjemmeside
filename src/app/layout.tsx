import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { site } from "@/lib/site";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "EMKA Danmark – find den rigtige motorolie", template: "%s · EMKA Danmark" },
  description:
    "Find den rigtige EMKA-motorolie til din bil. Søg på nummerplade eller på bilproducentens specifikation, f.eks. VW 504 00 eller BMW LL-04.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="da" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="sticky top-0 z-20 border-b border-line bg-background/85 backdrop-blur">
          <nav className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-5 py-4">
            <Link href="/" className="text-lg font-bold tracking-tight">
              EMKA <span className="text-accent">Danmark</span>
            </Link>
            <div className="flex items-center gap-5 text-sm">
              <Link href="/produkter" className="text-muted hover:text-foreground">
                Produkter
              </Link>
              <Link href="/find" className="rounded-md bg-accent px-3 py-1.5 font-semibold text-accent-ink hover:brightness-110">
                Find olie
              </Link>
            </div>
          </nav>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-sm text-muted sm:flex-row sm:justify-between">
            <div className="space-y-1">
              <p>{[site.company || "EMKA Danmark", site.cvr && `CVR ${site.cvr}`].filter(Boolean).join(" · ")}</p>
              {site.address && <p>{site.address}</p>}
              <p className="flex flex-wrap gap-x-4">
                {site.phone && <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="hover:text-foreground">{site.phone}</a>}
                {site.email && <a href={`mailto:${site.email}`} className="hover:text-foreground">{site.email}</a>}
              </p>
            </div>
            <p>Produktdata fra EMKA Automotive-kataloget 2026. Med forbehold for trykfejl.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
