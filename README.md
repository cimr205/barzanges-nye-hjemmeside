# EMKA Danmark – oliefinder

Kunden skriver sin nummerplade og får den EMKA-olie, der opfylder bilproducentens krav.
Svaret er altid bekræftet af EMKA Danmark – der gættes aldrig.

## Sådan virker det
1. **Bilregister:** et ugentligt job henter Motorstyrelsens offentlige statistikudtræk (FTP, ~7 GB) og gemmer
   tekniske data (mærke, model, variant, motorkode, brændstof, kW, årgang) for alle registrerede biler i Postgres.
2. **Opslag:** nummerplade → bil → bekræftede regler (motorkode eller model + årgang) → EMKA-olie.
3. **Ingen regel endnu?** Kunden sender en forespørgsel. EMKA Danmark finder producentens krav i `/admin`
   og gemmer det som regel. Næste kunde med samme motor får svaret automatisk.
4. **Katalog:** 70 produkter med 385 varenumre, trukket direkte fra EMKA Automotive 2026-PDF'en.
   En olie vises kun som match, hvis kravet står i EMKAs eget datablad.

## Kom i gang lokalt
```bash
pnpm install
pnpm dev          # http://localhost:3000 – lokal PGlite-database i .data/pglite
pnpm check        # typecheck + lint + tests
```
Admin lokalt: sæt `ADMIN_PASSWORD` (mindst 10 tegn) i `.env.local`, og gå til `/admin`.

Drift og deploy: se [docs/DRIFT.md](docs/DRIFT.md). Status og mangler: [docs/STATUS.md](docs/STATUS.md).
