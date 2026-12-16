import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <nav className="mb-8 flex flex-wrap items-center gap-4 border-b border-line pb-4 text-sm">
        <span className="font-semibold text-accent">Admin</span>
        <Link href="/admin" className="text-muted hover:text-foreground">Forespørgsler</Link>
        <Link href="/admin/bil" className="text-muted hover:text-foreground">Slå bil op</Link>
        <Link href="/admin/regler" className="text-muted hover:text-foreground">Bekræftede regler</Link>
      </nav>
      {children}
    </div>
  );
}
