"use client";

import { useActionState, useState } from "react";
import { searchBySpec, type Product } from "@/lib/spec";
import { createRule, type FormState } from "./actions";

export type RuleDefaults = {
  make?: string; model?: string; variant?: string; engine_code?: string; fuel?: string;
  year_from?: string; year_to?: string; spec?: string;
};
type Slim = Pick<Product, "slug" | "name" | "approvals" | "specs" | "viscosity" | "category"> & Partial<Product>;

const input = "w-full rounded-lg border border-line bg-background px-3 py-2 outline-none focus:border-accent";

export function RuleForm({ defaults, requestId, catalog }: { defaults: RuleDefaults; requestId?: string; catalog: Slim[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createRule, {});
  const v = { ...defaults, ...(state.values ?? {}) } as Record<string, string | undefined>;
  const [spec, setSpec] = useState(v.spec ?? "");
  const matches = spec.trim().length >= 3 ? searchBySpec(catalog as Product[], spec) : [];

  if (state.ok) {
    return (
      <div role="status" className="rounded-xl border border-accent/50 bg-accent/10 p-4">
        <p className="font-semibold">Reglen er gemt.</p>
        <p className="mt-1 text-sm text-muted">
          Kunder med en bil, der passer til reglen, får nu svaret automatisk på sitet. Husk at give kunden besked.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      {requestId && <input type="hidden" name="request_id" value={requestId} />}
      <p className="text-sm text-muted sm:col-span-2">
        Reglen gælder for alle biler, der passer på <strong>alle</strong> udfyldte felter. Motorkode er det sikreste. Tøm et felt
        for at gøre reglen bredere.
      </p>
      <F label="Mærke *"><input name="make" defaultValue={v.make} required className={input} /></F>
      <F label="Model"><input name="model" defaultValue={v.model} className={input} /></F>
      <F label="Motorkode"><input name="engine_code" defaultValue={v.engine_code} className={`${input} font-mono`} /></F>
      <F label="Variant"><input name="variant" defaultValue={v.variant} className={input} /></F>
      <F label="Brændstof"><input name="fuel" defaultValue={v.fuel} className={input} /></F>
      <div className="grid grid-cols-2 gap-3">
        <F label="Årgang fra"><input name="year_from" defaultValue={v.year_from} inputMode="numeric" className={input} /></F>
        <F label="Årgang til"><input name="year_to" defaultValue={v.year_to} inputMode="numeric" className={input} /></F>
      </div>
      <F label="Producentens krav * (f.eks. VW 504 00)" wide>
        <input name="spec" value={spec} onChange={(e) => setSpec(e.target.value)} required className={`${input} font-mono`} />
      </F>
      <F label="Anbefalet EMKA-olie (kun olier der nævner kravet)" wide>
        <select name="product_slug" defaultValue="" className={input}>
          <option value="">Vis alle godkendte olier til kunden</option>
          {matches.map((m) => (
            <option key={m.product.slug} value={m.product.slug}>
              {m.level === "approval" ? "✓ Godkendt" : "Kan bruges"}: {m.product.name} ({m.matched})
            </option>
          ))}
        </select>
        {spec.trim().length >= 3 && (
          <span className="text-xs text-muted">
            {matches.length
              ? `${matches.filter((m) => m.level === "approval").length} godkendt, ${matches.filter((m) => m.level !== "approval").length} "kan bruges".`
              : "Ingen EMKA-olie nævner dette krav. Tjek stavemåden."}
          </span>
        )}
      </F>
      <F label="Note til kunden (valgfri)" wide><input name="note" defaultValue={v.note} className={input} /></F>
      {state.error && <p role="alert" className="text-sm text-red-400 sm:col-span-2">{state.error}</p>}
      <div className="sm:col-span-2">
        <button disabled={pending} className="rounded-lg bg-accent px-5 py-2.5 font-semibold text-accent-ink disabled:opacity-60">
          {pending ? "Gemmer…" : requestId ? "Gem regel og markér som besvaret" : "Gem regel"}
        </button>
      </div>
    </form>
  );
}

function F({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <label className={`flex flex-col gap-1.5 text-sm ${wide ? "sm:col-span-2" : ""}`}>
      <span className="text-muted">{label}</span>
      {children}
    </label>
  );
}
