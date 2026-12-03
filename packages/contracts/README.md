# packages/contracts

Gedeelde schema's tussen frontend en backend. De API (services/sportiq/api) volgt dit schema en services/tests/test_api.py valideert ertegen; de frontend gebruikt dezelfde vormen.

| Bestand | Blueprint | Status |
|---|---|---|
| `fixture-analysis.schema.json` | p.35 | Vastgelegd. De demo-app toont een voorbeeld op `#system`. |
| `odds-snapshot.schema.json` | p.31 | Vastgelegd, nog geen bron gekoppeld. |

Te maken in fase 2: `fixture`, `team`, `player`, `lineup`, `prediction-lock`, `result`, `asset` (met licentievelden) en `agent-run`.
