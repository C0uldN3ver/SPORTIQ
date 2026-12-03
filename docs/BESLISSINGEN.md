# Beslissingen

Elke beslissing van de founders komt hier, met datum. Status OPEN = nog niet genomen. Bron: blueprint p.43.

| # | Beslissing | Status | Advies Claude | Besluit | Datum |
|---|---|---|---|---|---|
| B1 | Visuele acceptatie schermen en routes | OPEN | Eerst akkoord, daarna verder bouwen | | |
| B2 | Startcompetitie | OPEN | Eén competitie (Eredivisie of Premier League) | | |
| B3 | Historielengte | OPEN | 5 seizoenen | | |
| B4 | Dataprovider actuele data | OPEN | Sportmonks-proef + Football-Data.co.uk voor historie | | |
| B5 | Maandbudget data en hosting | OPEN | Plafond voor de eerste 3 maanden | | |
| B6 | Hosting | OPEN | EU-regio (AVG): Vercel voor de site, Render/Railway/Fly (Frankfurt) voor de API, Neon/Supabase (EU) voor de database | | |
| B7 | Propositie en doelgroep | OPEN | Onderzoekstool, geen tipdienst | | |
| B8 | Merknaam | OPEN | Eerst merkcheck SPORTIQ (BOIP, EUIPO) | | |
| B9 | Betaalprovider en prijzen | OPEN | Pas na juridische check en interviews | | |
| B10 | Werkverdeling | OPEN | A: product en acceptatie; B: data en model | | |
| B11 | Repo privé of publiek | OPEN | Privé | | |

## Technische keuzes die Claude al heeft gemaakt (terug te draaien)

| Datum | Keuze | Reden |
|---|---|---|
| 2026-12-03 | Eén Python-package `services/sportiq` met submodules `ingest`, `ml`, `api`, `research` in plaats van vier losse services | Minder overhead in deze fase; splitsen kan later zonder datamodel te wijzigen. Wijkt af van blueprint p.36. |
| 2026-12-03 | StatsBomb Open Data als eerste echte bron | Gratis, bereikbaar, met duidelijke voorwaarden; alleen onderzoek. |
| 2026-12-03 | Aftraptijd niet opslaan als de tijdzone onzeker is | StatsBomb-tijden zijn inconsistent (UTC en CET door elkaar). Niet gokken. |
| 2026-12-03 | Standaardmodel in de API: Elo | Laagste log loss in de eerste backtest; wordt herzien zodra er meer data is. |
