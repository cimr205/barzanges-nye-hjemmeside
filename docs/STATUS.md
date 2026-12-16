# Status – 2026-12-16

Genopbygget fra bunden på branch `feature/rebuild` (den gamle version blev aldrig pushet og gik tabt).

## Færdigt og testet
- **Katalog:** 49 motorolier + 8 ATF + 13 gearolier (70 produkter, 385 varenumre) fra EMKA Automotive 2026.
  ATF/gear tages kun med, når to uafhængige kilder i PDF'en giver samme navn.
- **Nummerpladeopslag:** egen kopi af Motorstyrelsens register. Importjob testet mod den rigtige FTP-fil
  (format, zip-strøm, 190.000 poster på 30 s) – den fulde import er IKKE kørt endnu (skal køre på Railway).
- **Bil → olie:** bekræftede regler pr. motorkode eller model/årgang. Olie afvises, hvis den ikke nævner kravet.
- **Forespørgsler:** gemmes i Postgres, e-mail via Resend (når nøgle er sat), admin-side til at besvare.
- **Admin:** login med adgangskode, signeret cookie, rate limit. Forespørgsler, opslag, regler.
- **Tjek:** `pnpm check` grøn (26 tests, inkl. test mod den rigtige Postgres-driver), `pnpm build` grøn,
  formularer testet end-to-end mod kørende server (som browser uden JavaScript).

## Mangler (kræver andre end mig)
1. **Deploy:** Railway-projekt + miljøvariabler (se docs/DRIFT.md). Kræver Cimraans ja.
2. **Fra kunden:** firmanavn, CVR, telefon, e-mail, adresse, domæne; evt. priser.
3. **Regler:** de første regler for de mest almindelige motorer (via /admin/bil).
4. **E-mail:** Resend-konto + verificeret afsenderdomæne (valgfrit, ellers ses forespørgsler i /admin).

## Kunne gøres bedre senere
- 19 ATF/gearolier er sprunget over (kan ikke bekræftes automatisk) – kan tilføjes efter manuel kontrol.
- Danske produkttekster (EMKAs tekster er engelske).
- SEO-sider pr. bilmodel ud fra bekræftede regler.
- Bestilling/webshop når priser foreligger.
