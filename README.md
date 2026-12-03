# SPORTIQ — Football Intelligence

Onderzoeksplatform voor voetbalvoorspellingen. Het zoekt verklaringen en geeft geen tips.
**Status:** de webapp werkt en is getest, maar toont nog **DEMO-data**. De backend werkt lokaal en in Docker: database, ingest van echte historische data (StatsBomb Open Data, alleen onderzoek), kwaliteitsgate, Elo- en Poisson/Dixon-Coles-modellen, walk-forward backtest, prediction lock en een read-only API. Nog niet gebouwd: koppeling webapp ↔ API, actuele data, hosting, accounts en betalingen. Zie [`docs/VOORBEREIDINGSPLAN.md`](docs/VOORBEREIDINGSPLAN.md) en [`docs/SETUP.md`](docs/SETUP.md).

## Snel starten

```bash
npm run dev            # serveert apps/web op http://localhost:5173 (Python 3 nodig)
npm install            # eenmalig: Playwright voor de tests
npx playwright install chromium
npm test               # scan, 71 blueprinttests, navigatie, routes × breedtes × modi, performance
```

Backend: zie [`docs/SETUP.md`](docs/SETUP.md) (`pip install -e "services[dev]"`, `sportiq ingest`, `sportiq backtest`, `sportiq serve`).

## Eerste echte resultaten

Walk-forward backtest op 1.317 wedstrijden (Premier League, La Liga, Serie A, Ligue 1, seizoen 2015/16, StatsBomb Open Data): Elo is aantoonbaar beter dan de basisfrequentie; Dixon-Coles in deze opzet niet. Volledig rapport, inclusief alle slechte resultaten: [`docs/rapporten/evaluatie-statsbomb-2015-16.md`](docs/rapporten/evaluatie-statsbomb-2015-16.md).

Je kunt `apps/web/index.html` ook direct in de browser openen: het is een statische app zonder build-stap.

## Structuur (blueprint p.36)

```
apps/web/              Webapp: 34 routes, Simple/Advanced, Emerald Stadium-design (vanilla JS, DEMO-data)
services/sportiq/      Python-backend
  db/                  datamodel (27 tabellen, blueprint p.15) + prediction lock
  ingest/              provideradapters (StatsBomb, nep-provider), ruwe snapshots, kwaliteitsgate
  ml/                  basisfrequentie, Elo, Poisson, Dixon-Coles, backtest, rapporten
  api/                 FastAPI, read-only, volgens packages/contracts
  research/            agents en audits .................... NOG NIET GEBOUWD
services/migrations/   Alembic-migraties (incl. Postgres-trigger voor de lock)
services/tests/        pytest
packages/contracts/    gedeelde JSON-schema's (API-respons, odds_snapshot)
tests/                 webapp-tests (e2e en statische scan)
docs/                  plan, beslissingen, rapporten, datadekking, licenties, modelkaart, QA
docker-compose.yml     PostgreSQL + API lokaal
render.yaml            optionele API-hosting (Frankfurt)
```

## Principes

- Verzonnen informatie wordt nooit als echt gepresenteerd. Elke waarde heeft een status: DEMO, LIVE, STALE, PARTIAL, BLOCKED of VERIFIED.
- Zonder kritieke data geen voorspelling, maar "onvoldoende data". Een uitgestelde wedstrijd wordt gearchiveerd en telt niet als verlies.
- Sleutels staan nooit in de frontend. Rechten worden server-side gecontroleerd.
- Geen ongeautoriseerde scraping, geen Bet365-scraping, geen automatische inzet en geen bookmakeraccounts. Telegram blijft geblokkeerd.
- Geen claim "live" zonder echte providerrespons, en geen claim "pixel perfect" zonder goedgekeurde baseline.
