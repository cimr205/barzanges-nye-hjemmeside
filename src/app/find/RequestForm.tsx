"use client";

import { useActionState } from "react";
import { submitOilRequest, type RequestState } from "./actions";

const input =
  "w-full rounded-lg border border-line bg-background px-3 py-2.5 outline-none focus:border-accent placeholder:text-muted/60";

export function RequestForm({ plate, spec, oil, hasVehicle = false }: { plate: string; spec: string; oil: string; hasVehicle?: boolean }) {
  const [state, action, pending] = useActionState<RequestState, FormData>(submitOilRequest, { ok: false });
  const f = state.fields ?? {};

  if (state.ok) {
    return (
      <div role="status" className="mt-5 rounded-xl border border-accent/50 bg-accent/10 p-5">
        <p className="font-semibold">Tak! Vi har modtaget din forespørgsel.</p>
        <p className="mt-1 text-sm text-muted">Vi vender tilbage med den rigtige olie til din bil.</p>
      </div>
    );
  }

  return (
    <form action={action} className="mt-5 grid gap-4 sm:grid-cols-2">
      <Field label="Nummerplade">
        <input name="plate" defaultValue={f.plate ?? plate} className={`${input} font-mono uppercase`} maxLength={10} />
      </Field>
      {!hasVehicle && (
        <>
      <Field label="Årgang">
        <input name="year" defaultValue={f.year} inputMode="numeric" maxLength={4} placeholder="2018" className={input} />
      </Field>
      <Field label="Mærke">
        <input name="make" defaultValue={f.make} placeholder="f.eks. Volkswagen" className={input} />
      </Field>
      <Field label="Model og motor">
        <input name="model" defaultValue={f.model} placeholder="f.eks. Golf 2.0 TDI" className={input} />
      </Field>
      <Field label="Brændstof">
        <select name="fuel" defaultValue={f.fuel ?? ""} className={input}>
          <option value="">Vælg</option>
          <option>Benzin</option>
          <option>Diesel</option>
          <option>Hybrid</option>
          <option>Andet</option>
        </select>
      </Field>
        </>
      )}
      <Field label="Specifikation (hvis du kender den)">
        <input name="spec" defaultValue={f.spec ?? spec} placeholder="f.eks. VW 507 00" className={`${input} font-mono`} />
      </Field>
      <Field label="Navn *">
        <input name="name" defaultValue={f.name} required autoComplete="name" className={input} />
      </Field>
      <Field label="Telefon">
        <input name="phone" type="tel" defaultValue={f.phone} autoComplete="tel" className={input} />
      </Field>
      <Field label="E-mail" wide>
        <input name="email" type="email" defaultValue={f.email} autoComplete="email" className={input} />
      </Field>
      <Field label="Besked" wide>
        <textarea
          name="message"
          rows={3}
          defaultValue={f.message ?? (oil ? `Jeg er interesseret i ${oil}.` : "")}
          className={input}
        />
      </Field>
      {/* honeypot */}
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      {state.error && (
        <p role="alert" className="text-red-400 sm:col-span-2">
          {state.error}
        </p>
      )}
      <div className="flex items-center gap-4 sm:col-span-2">
        <button
          disabled={pending}
          className="rounded-lg bg-accent px-6 py-3 font-semibold text-accent-ink hover:brightness-110 disabled:opacity-60"
        >
          {pending ? "Sender…" : "Send forespørgsel"}
        </button>
        <p className="text-xs text-muted">Skriv nummerplade eller mærke og model, samt telefon eller e-mail.</p>
      </div>
    </form>
  );
}

function Field({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <label className={`flex flex-col gap-1.5 text-sm ${wide ? "sm:col-span-2" : ""}`}>
      <span className="text-muted">{label}</span>
      {children}
    </label>
  );
}
