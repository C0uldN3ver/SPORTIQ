# Evaluatierapport: walk-forward backtest StatsBomb 2015/16

Gegenereerd op 2026-12-03 met `sportiq backtest`. Data: **StatsBomb Open Data** (Hudl), uitsluitend onderzoeksgebruik; bij publicatie bronvermelding StatsBomb + logo verplicht. Commercieel gebruik is niet bevestigd.

## Conclusie

- Over 1317 voorspelde wedstrijden heeft **Elo** de laagste log loss (1.0215). Ter vergelijking: de basisfrequentie haalt 1.0736.
- Log loss Dixon-Coles min Basisfrequentie: -0.0280 (95%-bootstrap -0.0559 tot 0.0004). Geen aantoonbaar verschil tussen Dixon-Coles en Basisfrequentie (interval bevat nul).
- Log loss Elo min Basisfrequentie: -0.0521 (95%-bootstrap -0.0733 tot -0.0309). Elo is beter dan Basisfrequentie (interval geheel onder nul).
- Log loss Dixon-Coles min Elo: 0.0241 (95%-bootstrap 0.0066 tot 0.0423). Dixon-Coles is slechter dan Elo (interval geheel boven nul).
- Log loss Dixon-Coles min Poisson: 0.0017 (95%-bootstrap -0.0020 tot 0.0055). Geen aantoonbaar verschil tussen Dixon-Coles en Poisson (interval bevat nul).
- Dit is **één seizoen per competitie**, met een koude start (geen vorig seizoen). Dat benadeelt Elo en de Poisson-modellen vroeg in het seizoen. Het is geen bewijs van een voordeel in de praktijk en zegt niets over winst.
- De modelparameters (K, thuisvoordeel, ξ, L2-straf, minimaal 5 wedstrijden) zijn vooraf vastgezet en niet op deze data afgestemd; afstemmen op dezelfde wedstrijden zou de uitkomst te mooi maken.
- Het model gebruikt alleen uitslagen. Line-ups, xG, blessures en odds ontbreken; elke voorspelling heeft daarom status PARTIAL.

## Opzet

- Per speeldag: trainen op alle wedstrijden **vóór** die datum, voorspellen, vergrendelen, daarna pas de uitslag verwerken.
- Een wedstrijd krijgt alleen een voorspelling als beide ploegen minstens 5 eerdere wedstrijden hebben; anders 'onvoldoende data' en die wedstrijd telt voor geen enkel model mee. Alle modellen krijgen dezelfde wedstrijden.
- Brier-conventie: gemiddelde som (p-y)^2 over thuis/gelijk/uit (0–2). Log loss: natuurlijke logaritme. RPS: geordend thuis < gelijk < uit.
- Modellen: basisfrequentie (thuis/gelijk/uit-verdeling in de competitie tot dan, Laplace-afgevlakt); Elo (start 1500, K=20, thuisvoordeel 60); Poisson (aanval/verdediging/thuisvoordeel, gelijke gewichten); Dixon-Coles (idem plus lage-scorecorrectie ρ en tijdsgewicht ξ = 0,0019 per dag).

## Totaal

| Model | n | Brier | Log loss 1X2 | RPS | Accuracy | Log loss exacte score | Top-score juist |
|---|---:|---:|---:|---:|---:|---:|---:|
| Basisfrequentie | 1317 | 0.6490 | 1.0736 | 0.2268 | 45.0% | – | – |
| Elo | 1317 | 0.6096 | 1.0215 | 0.2072 | 48.4% | – | – |
| Poisson | 1317 | 0.6237 | 1.0439 | 0.2125 | 48.4% | 2.9958 | 12.2% |
| Dixon-Coles | 1317 | 0.6242 | 1.0456 | 0.2124 | 47.7% | 2.9970 | 12.1% |

Werkelijke verdeling: thuis 45.3%, gelijk 26.5%, uit 28.2% (n = 1317).

## Per competitie en periode

### La Liga 2015/2016

380 wedstrijden, 330 voorspeld, 50 onvoldoende data, 0 vervallen. Dataset-hash `e7d3eaa97c7ad8f1…`

| Model | Brier | Log loss | Accuracy | Log loss 1e helft | Log loss 2e helft |
|---|---:|---:|---:|---:|---:|
| Basisfrequentie | 0.6325 | 1.0502 | 49.7% | 1.0461 | 1.0536 |
| Elo | 0.5859 | 0.9967 | 52.1% | 0.9773 | 1.0126 |
| Poisson | 0.5952 | 1.0025 | 50.3% | 1.0391 | 0.9723 |
| Dixon-Coles | 0.5963 | 1.0057 | 50.0% | 1.0444 | 0.9738 |

### Ligue 1 2015/2016

377 wedstrijden, 327 voorspeld, 50 onvoldoende data, 0 vervallen. Dataset-hash `5976c1e32079d1c7…`

| Model | Brier | Log loss | Accuracy | Log loss 1e helft | Log loss 2e helft |
|---|---:|---:|---:|---:|---:|
| Basisfrequentie | 0.6566 | 1.0844 | 43.1% | 1.0975 | 1.0757 |
| Elo | 0.6301 | 1.0480 | 45.9% | 1.0635 | 1.0378 |
| Poisson | 0.6400 | 1.0653 | 45.0% | 1.1327 | 1.0209 |
| Dixon-Coles | 0.6406 | 1.0669 | 44.6% | 1.1308 | 1.0247 |

### Premier League 2015/2016

380 wedstrijden, 330 voorspeld, 50 onvoldoende data, 0 vervallen. Dataset-hash `d8776b5f48f7951e…`

| Model | Brier | Log loss | Accuracy | Log loss 1e helft | Log loss 2e helft |
|---|---:|---:|---:|---:|---:|
| Basisfrequentie | 0.6591 | 1.0877 | 41.5% | 1.0970 | 1.0809 |
| Elo | 0.6208 | 1.0325 | 45.8% | 1.0689 | 1.0061 |
| Poisson | 0.6491 | 1.0870 | 46.4% | 1.1710 | 1.0260 |
| Dixon-Coles | 0.6487 | 1.0882 | 45.8% | 1.1771 | 1.0235 |

### Serie A 2015/2016

380 wedstrijden, 330 voorspeld, 50 onvoldoende data, 0 vervallen. Dataset-hash `e07eeca21109af89…`

| Model | Brier | Log loss | Accuracy | Log loss 1e helft | Log loss 2e helft |
|---|---:|---:|---:|---:|---:|
| Basisfrequentie | 0.6478 | 1.0720 | 45.5% | 1.0741 | 1.0703 |
| Elo | 0.6019 | 1.0089 | 49.7% | 1.0292 | 0.9922 |
| Poisson | 0.6106 | 1.0209 | 51.8% | 1.0811 | 0.9713 |
| Dixon-Coles | 0.6113 | 1.0218 | 50.3% | 1.0763 | 0.9769 |

## Kalibratie

Alle drie de uitkomstkansen samen, per kansklasse. Goed gekalibreerd = waargenomen frequentie binnen het 95%-interval rond de gemiddelde kans.

### Basisfrequentie (ECE 0.0082)

| Kansklasse | n | Gem. kans | Waargenomen | 95%-interval |
|---|---:|---:|---:|---|
| 0.2–0.3 | 1911 | 27.1% | 27.4% | 25.5% – 29.5% |
| 0.3–0.4 | 1118 | 34.3% | 33.2% | 30.5% – 36.0% |
| 0.4–0.5 | 826 | 44.3% | 45.5% | 42.2% – 48.9% |
| 0.5–0.6 | 96 | 51.4% | 47.9% | 38.2% – 57.8% |

### Elo (ECE 0.0205)

| Kansklasse | n | Gem. kans | Waargenomen | 95%-interval |
|---|---:|---:|---:|---|
| 0.0–0.1 | 164 | 5.4% | 10.4% | 6.6% – 16.0% |
| 0.1–0.2 | 295 | 15.6% | 13.6% | 10.1% – 17.9% |
| 0.2–0.3 | 1658 | 26.1% | 27.3% | 25.2% – 29.5% |
| 0.3–0.4 | 706 | 34.1% | 33.7% | 30.3% – 37.3% |
| 0.4–0.5 | 547 | 44.7% | 39.5% | 35.5% – 43.6% |
| 0.5–0.6 | 338 | 54.6% | 53.6% | 48.2% – 58.8% |
| 0.6–0.7 | 193 | 64.1% | 67.9% | 61.0% – 74.1% |
| 0.7–0.8 | 50 | 72.5% | 82.0% | 69.2% – 90.2% |

### Poisson (ECE 0.0521)

| Kansklasse | n | Gem. kans | Waargenomen | 95%-interval |
|---|---:|---:|---:|---|
| 0.0–0.1 | 247 | 6.4% | 11.3% | 8.0% – 15.9% |
| 0.1–0.2 | 615 | 15.7% | 21.5% | 18.4% – 24.9% |
| 0.2–0.3 | 1268 | 25.2% | 29.6% | 27.1% – 32.1% |
| 0.3–0.4 | 697 | 34.3% | 31.6% | 28.2% – 35.1% |
| 0.4–0.5 | 424 | 44.8% | 39.6% | 35.1% – 44.4% |
| 0.5–0.6 | 283 | 54.7% | 46.6% | 40.9% – 52.5% |
| 0.6–0.7 | 197 | 64.4% | 53.3% | 46.3% – 60.1% |
| 0.7–0.8 | 129 | 74.5% | 68.2% | 59.8% – 75.6% |
| 0.8–0.9 | 74 | 84.2% | 74.3% | 63.3% – 82.9% |
| 0.9–1.0 | 17 | 93.2% | 82.4% | 59.0% – 93.8% |

### Dixon-Coles (ECE 0.0516)

| Kansklasse | n | Gem. kans | Waargenomen | 95%-interval |
|---|---:|---:|---:|---|
| 0.0–0.1 | 270 | 6.3% | 11.1% | 7.9% – 15.4% |
| 0.1–0.2 | 601 | 15.7% | 22.3% | 19.2% – 25.8% |
| 0.2–0.3 | 1178 | 25.4% | 29.6% | 27.1% – 32.3% |
| 0.3–0.4 | 806 | 34.2% | 32.4% | 29.2% – 35.7% |
| 0.4–0.5 | 417 | 44.7% | 37.6% | 33.1% – 42.4% |
| 0.5–0.6 | 271 | 54.8% | 48.0% | 42.1% – 53.9% |
| 0.6–0.7 | 194 | 64.5% | 53.6% | 46.6% – 60.5% |
| 0.7–0.8 | 130 | 74.8% | 67.7% | 59.2% – 75.1% |
| 0.8–0.9 | 66 | 84.6% | 74.2% | 62.6% – 83.3% |
| 0.9–1.0 | 18 | 92.9% | 83.3% | 60.8% – 94.2% |

## Niet meegenomen

- 1. Bundesliga 2015/2016: 34 van 306 wedstrijden aanwezig: kwaliteitsgate INSUFFICIENT_COVERAGE

## Reproduceren

```bash
sportiq db-upgrade
sportiq ingest --preset statsbomb-2015-16
sportiq backtest
```

Dezelfde data geeft dezelfde dataset-hashes en dezelfde cijfers. Bij een tweede run worden de vergrendelde voorspellingen vergeleken; elke afwijking stopt de run met een reproduceerbaarheidsfout.
