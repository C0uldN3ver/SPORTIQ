# SPORTIQ — Football Intelligence

Onderzoeksplatform voor voetbalvoorspellingen. Het zoekt verklaringen en geeft geen tips.
**Status: fase 0 (fundament).** De webapp werkt en is getest, maar draait volledig op **DEMO-data**. Backend, echte data, accounts en betalingen zijn nog niet gebouwd; zie [`docs/VOORBEREIDINGSPLAN.md`](docs/VOORBEREIDINGSPLAN.md).

## Snel starten

```bash
npm run dev            # serveert apps/web op http://localhost:5173 (Python 3 nodig)
npm install            # eenmalig: Playwright voor de tests
npx playwright install chromium
npm test               # scan, 71 blueprinttests, navigatie, routes × breedtes × modi, performance
```

Je kunt `apps/web/index.html` ook direct in de browser openen: het is een statische app zonder build-stap.

## Structuur (blueprint p.36)

```
apps/web/              Webapp: 34 routes, Simple/Advanced, Emerald Stadium-design (vanilla JS, DEMO-data)
services/api/          FastAPI, auth, RBAC, billing ........ NOG NIET GEBOUWD
services/ingest/       provideradapters, snapshots, ETL ..... NOG NIET GEBOUWD
services/ml/           features, training, kalibratie ....... NOG NIET GEBOUWD
services/research/     audits, agents, experimenten ......... NOG NIET GEBOUWD
packages/contracts/    gedeelde JSON-schema's (API-respons, odds_snapshot)
infra/                 Docker, migraties, secret-verwijzingen  NOG NIET GEBOUWD
tests/                 e2e en statische scan; CI blokkeert bij falen
docs/                  voorbereidingsplan, eisenlijst (RTM), QA, schermafbeeldingen
```

## Principes

- Verzonnen informatie wordt nooit als echt gepresenteerd. Elke waarde heeft een status: DEMO, LIVE, STALE, PARTIAL, BLOCKED of VERIFIED.
- Zonder kritieke data geen voorspelling, maar "onvoldoende data". Een uitgestelde wedstrijd wordt gearchiveerd en telt niet als verlies.
- Sleutels staan nooit in de frontend. Rechten worden server-side gecontroleerd.
- Geen ongeautoriseerde scraping, geen Bet365-scraping, geen automatische inzet en geen bookmakeraccounts. Telegram blijft geblokkeerd.
- Geen claim "live" zonder echte providerrespons, en geen claim "pixel perfect" zonder goedgekeurde baseline.
