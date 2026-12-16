# Drift: Railway

Ét Railway-projekt med tre services:

| Service   | Hvad                         | Config                    |
|-----------|------------------------------|---------------------------|
| Postgres  | Database                     | Railways Postgres-skabelon |
| web       | Next.js-sitet                | `railway.json`            |
| importer  | Ugentlig DMR-import (cron)   | `railway.importer.json`   |

## Opsætning (første gang)
1. Opret projekt, tilføj **Postgres**.
2. Tilføj service **web** fra GitHub-repoet. Config-fil: `railway.json`.
   Miljøvariabler (se `.env.example`):
   - `DATABASE_URL=${{Postgres.DATABASE_URL}}`
   - `ADMIN_PASSWORD` (lang, tilfældig), `SITE_URL` (sitets offentlige adresse)
   - `NEXT_PUBLIC_COMPANY_*` (firmaoplysninger – vises i footeren; bages ind ved build)
   - Valgfrit e-mail: `RESEND_API_KEY`, `MAIL_FROM`, `NOTIFY_EMAIL`
3. Tilføj service **importer** fra samme repo. Config-fil: `railway.importer.json`.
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
