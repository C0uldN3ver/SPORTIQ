# Modelkaart

| | |
|---|---|
| Modellen | `basisfrequentie-1.0.0`, `elo-1.0.0`, `poisson-1.0.0`, `dixon-coles-1.0.0` |
| Code | `services/sportiq/ml/` |
| Doel | Kansverdeling thuis/gelijk/uit (en voor Poisson/Dixon-Coles een scorematrix) vóór de wedstrijd |
| Invoer | Alleen uitslagen van eerdere wedstrijden in hetzelfde seizoen (point-in-time) |
| Niet gebruikt | Line-ups, blessures, xG, odds, nieuws, taalmodellen |
| Training | Per speeldag opnieuw, uitsluitend op wedstrijden vóór die datum |
| Gate | Minimaal 5 eerdere wedstrijden per ploeg, anders "onvoldoende data" |
| Evaluatie | `docs/rapporten/evaluatie-statsbomb-2015-16.md`: 1.317 wedstrijden, 4 competities, 2015/16 |
| Belangrijkste uitkomst | Elo is beter dan de basisfrequentie (log loss −0,052; 95%-interval −0,073 tot −0,031). Dixon-Coles is in deze opzet niet aantoonbaar beter dan de basisfrequentie en slechter dan Elo. |
| Beperkingen | Eén seizoen per competitie, koude start, geen vorig seizoen, geen spelersinformatie. Niet geschikt om winst of een voordeel op de markt te claimen. |
| Status | Onderzoek. Elke voorspelling heeft data_status PARTIAL. |
| Volgende stap | Meer seizoenen (startcompetitie, B2/B3), parameters kiezen op een aparte validatieperiode, daarna pas een onaangeroerde testperiode. |
