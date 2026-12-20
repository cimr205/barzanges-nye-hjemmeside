# Drift: Railway

Ét Railway-projekt med tre services:

Projekt: **emka-danmark** (workspace "Cimraan Farah's Projects"), miljø `production`.
Sitet: https://web-production-db9f740e.up.railway.app (indtil eget domæne er sat op).

| Service   | Hvad                       | Indstillinger (sat direkte på servicen i Railway)                         |
|-----------|----------------------------|----------------------------------------------------------------------------|
| Postgres  | Database                   | Railways Postgres-skabelon                                                 |
| web       | Next.js-sitet              | build `pnpm build`, start `pnpm start`, health `/api/health`, restart ON_FAILURE |
| importer  | Ugentlig DMR-import (cron) | build `echo importjob`, start `node scripts/dmr-import.ts`, cron `0 3 * * 1`, restart NEVER |

Begge services deployer fra GitHub `cimr205/barzanges-nye-hjemmeside`, branch `feature/rebuild`.
Railway har udfaset `railway.json` (Config as Code), derfor ligger indstillingerne på servicerne.

## Opsætning (første gang)
1. Opret projekt, tilføj **Postgres**.
2. Tilføj service **web** fra GitHub-repoet med indstillingerne i tabellen.
   Miljøvariabler (se `.env.example`):
   - `DATABASE_URL=${{Postgres.DATABASE_URL}}`
   - `ADMIN_PASSWORD` (lang, tilfældig), `SITE_URL` (sitets offentlige adresse)
   - `NEXT_PUBLIC_COMPANY_*` (firmaoplysninger – vises i footeren; bages ind ved build)
   - Valgfrit e-mail: `RESEND_API_KEY`, `MAIL_FROM`, `NOTIFY_EMAIL`
3. Tilføj service **importer** fra samme repo med indstillingerne i tabellen.
   Miljøvariabel: `DATABASE_URL=${{Postgres.DATABASE_URL}}`.
   Kører mandag kl. 03:00 UTC (filen udgives lørdag aften). Kør den manuelt første gang.
4. Tjek: `/api/health` svarer `{"ok":true}`, og `/admin` viser antal køretøjer.

## Importjobbet
- Springer over, hvis den nyeste fil allerede er importeret (`--force` tvinger).
- Fejler importen, bevares de gamle data; fejlen ses i `/admin` og i Railway-loggen.
- Forventet varighed: omkring en time (målt lokalt: ~6.000 poster/s; filen har ~20 mio. poster).
- Gemmer kun tekniske data. Ingen ejere, CVR-numre eller stelnumre.

## Kendte grænser
- Rate limits (opslag, forespørgsler, login) ligger i hukommelsen pr. proces. Fint med én web-instans.
- Lokalt kan PGlite kun bruges af én proces ad gangen: stop dev-serveren før `pnpm dmr:import --file ...`.
