# Setup

## Webapp (DEMO-data)

```bash
npm run dev                      # http://localhost:5173  (Python 3 nodig)
npm install && npx playwright install chromium
npm test                         # scan, blueprint, navigatie, routes, performance
```

## Backend (echte historische data)

Vereist Python 3.11+. Zonder `DATABASE_URL` gebruikt de backend een lokale SQLite-database in `data/`.

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install -e "services[dev]"

sportiq db-upgrade                             # migraties
sportiq ingest --preset statsbomb-2015-16      # 5 competities ophalen (StatsBomb Open Data)
sportiq coverage                               # docs/data/datadekking.md
sportiq backtest                               # docs/rapporten/evaluatie-statsbomb-2015-16.{md,json}
sportiq serve                                  # API op http://127.0.0.1:8000/docs

python -m pytest -q services/tests             # backend-tests
```

Met Docker (PostgreSQL + API):

```bash
docker compose up --build
docker compose exec api sportiq ingest --preset statsbomb-2015-16
docker compose exec api sportiq backtest --out /data/rapporten
```

## API-endpoints (read-only)

| Endpoint | Inhoud |
|---|---|
| `GET /health` | status |
| `GET /v1/sources` | bronnen met rechtenstatus |
| `GET /v1/competitions` | seizoenen met dekking |
| `GET /v1/fixtures?date=&season_id=&status=` | wedstrijden met uitslag |
| `GET /v1/fixtures/{id}/analysis?model=` | analyse volgens `packages/contracts/fixture-analysis.schema.json` |
| `GET /v1/predictions?fixture_id=` | alle vergrendelde voorspellingen per model |
| `GET /v1/models` | modelregister |
| `GET /v1/reports/backtest` | laatste evaluatierapport |

## Omgevingsvariabelen

Zie `.env.example`. Sleutels staan nooit in de repo; zet ze als secret bij de host.
