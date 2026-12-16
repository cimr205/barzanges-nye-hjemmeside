"use client";

import { useActionState } from "react";
import { login, type FormState } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(login, {});
  return (
    <form action={action} className="mt-6 flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-muted">Adgangskode</span>
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="rounded-lg border border-line bg-surface px-3 py-2.5 outline-none focus:border-accent"
        />
      </label>
      {state.error && <p role="alert" className="text-sm text-red-400">{state.error}</p>}
      <button disabled={pending} className="rounded-lg bg-accent px-5 py-2.5 font-semibold text-accent-ink disabled:opacity-60">
        {pending ? "Logger ind…" : "Log ind"}
      </button>
    </form>
  );
}
