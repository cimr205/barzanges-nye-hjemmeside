# EMKA Danmark – oliefinder

Læs også AGENTS.md (Next.js 16.5: læs docs i node_modules/next/dist/docs før du skriver kode).

## Regler
- **Gæt aldrig olie.** Vis kun en olie som match, når kravet står ordret i EMKAs datablad (data/catalog.json).
  "Manufacturer approvals" = officielt godkendt; "Can be used with" = kan bruges. Hold de to adskilt i UI.
- Varenumre og specifikationer kommer kun fra PDF'en via scripts/extract-catalog.mjs. Ret aldrig catalog.json i hånden.
- Ingen påstande om EMKA/forhandleren (årstal, leveringstid, priser), som ikke er bekræftet af kunden.
- Ingen tunge installationer på Mac'en (ingen browsere/modeller). Commit/push/deploy kun efter Cimraans ja.

## Kommandoer (pnpm ligger i ~/.local/bin)
- `pnpm dev` / `pnpm build` / `pnpm start`
- `pnpm check` = typecheck + lint + tests (node --test; Postgres-driveren testes via PGlite-socket, intet Docker)
- `pnpm dmr:list` / `pnpm dmr:import [--file x.zip|--force]` – kør ALDRIG den fulde import lokalt (7 GB)
- Katalog: `swift scripts/pdftext.swift <pdf> > /tmp/emka.txt && pnpm catalog:extract /tmp/emka.txt`

## Opbygning
- src/lib/spec.ts – ren logik (spec-søgning, filtrering, nummerplader)
- src/lib/dmr-parse.ts + dmr-import.ts – parser/import af Motorstyrelsens udtræk (strøm, batches, swap ved fuld import)
- src/lib/oil-rules.ts – bekræftede regler bil → krav; validering afviser olie der ikke nævner kravet
- src/lib/db.ts + schema.ts – Postgres (DATABASE_URL) eller PGlite lokalt; skema køres ved opstart
- src/lib/vehicle.ts, requests.ts, notify.ts, auth.ts, session.ts – opslag, forespørgsler, e-mail, admin-login
- src/app/admin – forespørgsler, opslag, regler (alt bag requireAdmin; cookies() læses altid først)
- src/proxy.ts – 404 for ukendte produkt-slugs (dynamicParams findes ikke med Cache Components)
- scripts/dmr-import.ts – importjobbet (Railway cron); scripts/extract-catalog.mjs – katalog fra PDF

## Faldgruber
- Cache Components: alt der læser searchParams/params/cookies skal ligge i <Suspense>.
- PGlite/postgres skal være i serverExternalPackages (ellers fejler server actions).
- jsonb-parametre: brug `$n::text::jsonb` (postgres.js dobbelt-koder ellers).
- Railway: railway.json er udfaset; service-indstillinger ligger på servicerne (docs/DRIFT.md).
- Drift: docs/DRIFT.md. Status: docs/STATUS.md.
