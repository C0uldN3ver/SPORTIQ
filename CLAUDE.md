# Instructies voor Claude en andere AI's in deze repo

## Lees eerst
1. `docs/VOORBEREIDINGSPLAN.md`: stand van zaken, fasen, open beslissingen.
2. `docs/qa/rtm.csv`: 262 eisen met status (T = getest, I = geïmplementeerd, P = deels, D = gedocumenteerd, N = niet, B = blocker).
3. `docs/qa/instructie_vs_blueprint.csv`: gemaakte keuzes waar de founder-instructie en de blueprint botsen.
De bron-PDF's (V4 Master Blueprint, Founder-instructie) staan niet in de repo; vraag de founder ernaar als je ze nodig hebt.

## Webapp (`apps/web`)
- Vanilla JS-SPA met hash-router. Volgorde van de scripts: `data.js → spec.js → visuals.js → core.js → views1.js → views2.js`.
- Globale state `S`; gedelegeerde events via `data-act`, `data-set`/`data-val`, `data-in` en `data-act-change`.
- Design: `sportiq.css` en `sportiq-cinematic.css` (goedgekeurd, niet wijzigen zonder akkoord), `app.css` (app-specifiek).
- Tijd: opslag in Europe/Amsterdam-wandtijd, `C.utcMs` rekent om naar UTC, weergave via `Intl` in `S.tz`.
- Alle data in `data.js` is DEMO (seed-gebaseerd). Vervang die nooit door "echt ogende" verzonnen data.

## Backend (`services/sportiq`)
- Installeer met `pip install -e "services[dev]"`; tests: `python -m pytest -q services/tests` (met `SPORTIQ_TEST_PG_URL` ook de Postgres-trigger).
- Volgorde: ingest (adapter → RawStore → `quality.run_gate` → `pipeline`) → `ml.backtest` (walk-forward) → `ml.lock` → API.
- Vergrendelde voorspellingen nooit wijzigen; een herberekening moet identiek zijn (`ReproducibilityError`).
- Elke bron staat in `sources` met rechtenstatus; `research_only` mag niet in het betaalde product.
- Modelparameters nooit afstemmen op dezelfde wedstrijden waarop je evalueert.

## Regels
- Draai `npm test` vóór elke commit; CI blokkeert bij falen. Schakel nooit een test uit om groen te krijgen.
- Geen sleutels in code, commits of chat. Vraag ze aan via het beveiligde credential-formulier.
- Geen netwerkverkeer vanuit `apps/web` naar providers; dat loopt via `services/api`.
- Behoud bestaande functies (blueprint: "geen complete rewrite zonder regressietests").
- Rapporteer eerlijk: wat getest is, wat demo is en wat blokkeert.
