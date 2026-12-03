# SPORTIQ — Volledig voorbereidingsplan

Versie 1 · 2 december 2026 · basis: SPORTIQ V4 Master Blueprint (89 p.), V4 Founder-instructie (§01–§37) en de huidige app (`apps/web`).

Dit plan beschrijft wat nodig is om van de huidige demo een werkend product te maken dat echte, controleerbare voetbaldata gebruikt. Het staat per onderdeel aangegeven wie het doet: **Claude** (code, tests, documentatie, in deze repo) of **jij** (beslissingen, accounts, contracten, betalingen, juridisch).

---

## 0. Eerst dit: de eerlijke uitgangssituatie

| Onderdeel | Stand nu |
|---|---|
| Frontend | 34 routes werken, Simple en Advanced, getest op 320–1440 px. Alles wat je ziet is **DEMO-data** (verzonnen clubs en spelers, vaste demodatum 2 december 2026). |
| Backend | **Werkt lokaal en in Docker (3 december 2026):** database (27 tabellen), ingest met kwaliteitsgate, prediction lock, read-only API. Nog niet gehost. |
| Voorspellingsmodel | Basisfrequentie, Elo, Poisson en Dixon-Coles, getraind en getest op 1.317 echte wedstrijden (2015/16). Elo is aantoonbaar beter dan de basisfrequentie; bewijs van een praktisch voordeel is er niet. De app zelf rekent nog met handmatige demo-parameters. |
| Echte data | **Historisch, alleen onderzoek:** StatsBomb Open Data 2015/16 (Premier League, La Liga, Serie A, Ligue 1). Actuele data: nog geen provider gekozen en geen rechtencheck. Accounts en betalingen: nog niet gebouwd. |
| Netwerk in deze Claude-omgeving | Getest op 2 december 2026: `raw.githubusercontent.com` (StatsBomb Open Data) en `api.anthropic.com` zijn **bereikbaar**. `football-data.co.uk`, `api.sportmonks.com` en `v3.football.api-sports.io` worden door de netwerkinstelling **geblokkeerd**. Zodra je een bron kiest, vraag ik die host aan via een goedkeuringskaart. |
| Repo | Deze repo is **publiek**. Zie §8. |

"Alles vullen met factual data" kan pas wanneer drie dingen geregeld zijn: (1) een gekozen bron, (2) het recht om die data in een betaald product te tonen, (3) een server die de sleutel geheim houdt. Echte data in de huidige statische pagina zetten zou de API-sleutel publiek maken, en dat verbiedt je eigen instructie.

---

## 1. Doelarchitectuur (blueprint p.14–17, p.36)

```
Bron (provider-API / CSV)
  → services/ingest   ruwe snapshot + checksum → normaliseren naar interne ID's → data-quality gate
  → PostgreSQL        fixtures, teams, spelers, line-ups, events, observations, assets + licenties
  → services/ml       point-in-time features → Elo/Poisson/Dixon-Coles → kalibratie → prediction lock
  → services/api      FastAPI: /v1/fixtures, /v1/fixtures/{id}/analysis, predictions, audits, auth, RBAC
  → apps/web          huidige UI, haalt data uit de API in plaats van uit data.js
  → services/research audits na de wedstrijd, champion/challenger, AI-agents (alleen onderzoek, geen kansberekening)
```

| Laag | Keuze uit de blueprint | Mijn advies voor de start |
|---|---|---|
| Frontend | React + TypeScript, Vite, PWA | **Eerst de huidige app aan de API koppelen** (blueprint: "geen complete rewrite zonder regressietests"). Daarna gefaseerd naar React + TS, met de 71 blueprinttests als vangnet. |
| API | FastAPI + Pydantic | Zo laten. |
| Database | PostgreSQL + Alembic | Managed PostgreSQL in de EU. |
| Ruwe opslag | S3-compatibel | In fase 2 kan dit een tabel met JSON en checksum zijn; object storage pas bij groei. |
| Jobs | Eerst cron of worker | GitHub Actions-cron of een cron bij de host voor de dagelijkse sync. |
| ML | NumPy, pandas, SciPy, scikit-learn | Zo laten; XGBoost of LightGBM pas als de baseline is verslagen. |
| Observability | Sentry en logs | Sentry (gratis instap) plus gestructureerde logs. |
| CI | GitHub Actions, Playwright, pytest | **Draait al** voor de webapp (`.github/workflows/ci.yml`). |

---

## 2. Tools en diensten die je nodig hebt

Prijzen alleen als ze in de blueprint stonden (gecontroleerd op 2 december 2026). Voor alle andere: offerte of prijspagina opnieuw controleren. Ik verzin geen bedragen.

### 2a. Nodig voor fase 2 (echte data, nog zonder betalende leden)

| # | Wat | Waarvoor | Kandidaten | Kosten | Wie |
|---|---|---|---|---|---|
| 1 | GitHub (heb je) | Code, CI, issues | `C0uldN3ver/SPORTIQ` | gratis | ✔ |
| 2 | Hosting frontend | De site online | Vercel, Cloudflare Pages of Netlify | gratis instap, controleren | jij: account; Claude: configuratie |
| 3 | Hosting API en worker | FastAPI en de dagelijkse sync | Render, Railway, Fly.io (EU-regio), Hetzner of Scaleway (EU) | controleren | jij: account; Claude: Dockerfile en deploy-config |
| 4 | Database | PostgreSQL | Neon, Supabase (EU-regio) of de DB van de API-host | gratis instap, controleren | jij: account; Claude: schema en migraties |
| 5 | Historische data | Uitslagen, schoten, odds historisch | **Football-Data.co.uk** [S01] | gratis toegankelijk; rechten voor commercieel gebruik controleren | jij: voorwaarden lezen; Claude: adapter |
| 6 | Event-data (selectief) | Events en line-ups voor onderzoek | **StatsBomb Open Data** [S02] | gratis; licentie en attributie verplicht | Claude: adapter (nu al bereikbaar) |
| 7 | Actuele fixtures, line-ups, spelers | Dagoverzicht, line-upstatus | **Sportmonks** [S03] (of API-Football als tweede kandidaat) | Sportmonks vanaf €29/mnd [S03]; historie en odds extra | jij: proefaccount en **schriftelijke bevestiging van commerciële rechten**; Claude: adapter |
| 8 | Error tracking | Fouten in productie zien | Sentry | gratis instap | jij: account; Claude: integratie |

### 2b. Nodig voor later (fase 5–7)

| # | Wat | Waarvoor | Kandidaten | Wie |
|---|---|---|---|---|
| 9 | Claude API-sleutel | Onderzoeksagents (samenvatten, audits), **niet** voor kansen | Anthropic Console | jij: account en budgetlimiet; Claude: agentcode |
| 10 | Odds-bron | Alleen benchmark en onderzoek | Sportmonks Odds of Odds API [S05]; **geen Bet365-scraping** | jij: licentie; Claude: adapter |
| 11 | Betaalprovider | Abonnementen Access, Pro en Elite | Mollie (NL, iDEAL) of Stripe | jij: account, KvK en verificatie; Claude: integratie in testmodus |
| 12 | E-mail | Activatiecodes, wachtwoordherstel | Postmark, Resend of Brevo | jij: account en domein; Claude: integratie |
| 13 | Domein | sportiq.… | registrar naar keuze | jij (na merkcheck) |
| 14 | Beeldrechten | Clublogo's en spelersfoto's | Provider-beeldverwijzingen met eigen rechtencheck [S04], of neutrale fallback | jij: licentie; Claude: Asset Manager (bestaat al in demovorm) |

### 2c. Tools die ík gebruik (heb je niets voor nodig)

Git en GitHub-API, Node en Playwright (tests en screenshots), Python (FastAPI, pandas, SciPy, pytest), Docker-configuratie, JSON Schema, GitHub Actions. Ik draai in een tijdelijke cloudcontainer: alles wat blijft, staat in deze repo.

---

## 3. Wat ik (Claude) kan bouwen

| Onderdeel | Wat ik oplever | Afhankelijk van |
|---|---|---|
| **Repo-fundament** | ✔ Gedaan: opgeschoond, structuur volgens blueprint p.36, app in `apps/web`, 5 testsuites, CI, `.env.example`, contracts. | — |
| **Database-schema** | Alle tabellen uit blueprint p.15 (fixtures, line-ups, events, observations, source_registry, feature_snapshots, predictions, results, audits, assets en licenties, users, roles, codes, agent_runs) met Alembic-migraties. | DB-keuze |
| **Ingest** | Adapters per bron met typed interface, ruwe snapshot plus checksum, mapping naar interne ID's, data-quality gate ("onvoldoende data" in plaats van gokken), idempotente dagelijkse sync met retries en rate limiting. | Bronkeuze, sleutel, netwerktoegang |
| **Dagoverzicht met echte fixtures** | Home toont echte wedstrijden van vandaag in jouw tijdzone, met line-upstatus verwacht/bevestigd/onbekend. | Ingest |
| **Model-baseline** | Elo en Poisson/Dixon-Coles op historische data, point-in-time features (geen datalek), walk-forward backtest, Brier, log loss en kalibratie. Het rapport toont **ook de slechte resultaten**. | Historische data |
| **Prediction lock en uitslagen** | Vergrendelen op T-24h, T-6h en T-60m met dataset_hash, uitslag koppelen, uitgestelde wedstrijden archiveren. Het journaal wordt echt. | Model en ingest |
| **API** | FastAPI-endpoints volgens `packages/contracts`, OpenAPI-documentatie, tests. | DB |
| **Frontend-koppeling** | `data.js` vervangen door API-calls; DEMO-labels verdwijnen alleen waar data echt LIVE of VERIFIED is. | API |
| **Leden en admin** | Accounts, server-side rollen (founder, member, admin), SIQ-toegangscodes (gehasht, eenmalig, met vervaldatum), adminpaneel, auditlog. | Hosting, e-mail |
| **Betalingen** | Integratie in **testmodus**, webhooks met replay-bescherming, code pas na bevestigde betaling. Live zetten pas na juridische go. | Betaalprovider, juridisch |
| **AI-agents** | Onderzoeks- en auditagents via de Claude API, met kosten per run gelogd en status uit echte runs. Geen LLM voor kansen. | API-sleutel |
| **Documentatie** | Setup, runbooks, model cards, licentieregister, datadekkingsrapport, evaluatierapport en QA-matrix. | — |

## 4. Wat ik níet kan (dit ligt bij jou)

- Accounts aanmaken, contracten tekenen of abonnementen betalen.
- Beoordelen of je de data commercieel mag gebruiken. Ik lees voorwaarden en zet vragen klaar, maar de beslissing (en bij twijfel een jurist) is van jou.
- Juridisch advies geven (Ksa, AVG, ACM, btw en crypto). Ik maak de checklist, een specialist moet het toetsen.
- KvK-inschrijving, merkregistratie (BOIP) en domeinregistratie.
- Gebruikers interviewen of visueel accepteren: dat zijn jouw "go"-momenten.
- Sleutels in de chat ontvangen. Plak ze nooit in de chat; ik vraag ze aan via een beveiligd formulier, of jij zet ze als secret bij de host.

---

## 5. Wat ik van jou nodig heb

### A. Beslissingen (blueprint p.43 "open beslissingen")

| # | Beslissing | Mijn advies |
|---|---|---|
| B1 | **Visuele acceptatie** van de huidige schermen en routes | Eerst akkoord, daarna bouwen (blueprint p.43). |
| B2 | **Competities voor de start** | Klein beginnen met **één competitie**, bijvoorbeeld de Eredivisie of de Premier League (blueprint: "test één kleine competitie voordat er veel data wordt ingekocht"). |
| B3 | **Historielengte** | 5 seizoenen voor de baseline. |
| B4 | **Dataprovider voor actuele data** | Sportmonks-proef plus Football-Data.co.uk voor historie. Eerst een veldmatrix maken (zie §6, fase 2a). |
| B5 | **Budget per maand** voor fase 2 | Noem een plafond. De blueprint schat €50–€150/mnd exclusief uren, en dat is geen offerte. |
| B6 | **Hosting** (frontend, API, DB) | EU-regio vanwege de AVG. |
| B7 | **Doelgroep en propositie** | Onderzoeks- en analysetool, **geen** tipdienst. Dit bepaalt een groot deel van de juridische vragen. |
| B8 | **Merknaam** | "SPORTIQ" is voorlopig: eerst een merkcheck. |
| B9 | **Betaalprovider en prijzen** | Pas na de juridische check en gebruikersinterviews. |
| B10 | **Werkverdeling** Founder A / Founder B | Blueprint p.43: A = product, design en acceptatie; B = data, providers en modelmetrics. |
| B11 | **Repo privé of publiek** | **Privé** (zie §8). |

### B. Accounts en toegang (in deze volgorde)

1. Hostingaccount frontend → koppel aan deze GitHub-repo.
2. Database-account (EU-regio).
3. Sportmonks-proef (of je gekozen provider) → API-sleutel via mijn beveiligde formulier.
4. Netwerktoegang in deze Claude-omgeving voor die provider: ik vraag die aan zodra we bouwen, jij keurt de kaart goed.
5. Later: Anthropic API-sleutel (met maandlimiet), Sentry, e-mail, betaalprovider.

### C. Juridisch en zakelijk (parallel, buiten de code)

- [ ] Voorwaarden van elke databron lezen: is **commerciële weergave** toegestaan? Laat dat schriftelijk bevestigen [S04, S05].
- [ ] Ksa-check: valt de propositie onder werving of reclame voor kansspelen? Geen affiliatelinks voor een juridisch oordeel [S11–S14].
- [ ] AVG: privacyverklaring, verwerkersovereenkomsten met host, DB en e-mail, en een bewaartermijnbeleid.
- [ ] Algemene voorwaarden en abonnementsregels (ACM: opzegbaarheid, prijsduidelijkheid).
- [ ] KvK, btw en boekhouding. Crypto alleen na apart advies [S15–S17].
- [ ] Merkcheck "SPORTIQ" (BOIP en EUIPO).

---

## 6. Fasering met "klaar"-criteria

Een fase is klaar wanneer de vooraf vastgestelde test slaagt **en** er bewijs is (blueprint p.44). Een mooie demo telt niet als klaar.

| Fase | Inhoud | Klaar wanneer | Wachten op |
|---|---|---|---|
| **0 — Fundament** ✔ | Repo opgeschoond, app geëxporteerd, tests en CI, contracts, dit plan | Lokaal: 71/71 blueprint, 340/340 route-renders | — |
| **1 — Acceptatie** | Jij keurt de schermen goed en neemt beslissingen B1–B6 | Beslissingen vastgelegd in `docs/BESLISSINGEN.md` | jou |
| **2a — Providerproef** | Proefdata ophalen; veldmatrix per competitie en seizoen (xG, line-ups, blessures, timestamps, odds, beelden); missende velden en latentie meten | Rapport `docs/data/veldmatrix.md`, met kosten en rechtenvragen | proefsleutel en netwerk |
| **2b — Data Foundation** (deels ✔) | DB-schema, ingest, data-quality gate, historisch datasetmanifest | Eén competitie volledig geladen; gate test "onvoldoende data"; idempotente sync | DB-account |
| **3 — Baseline-model** (eerste versie ✔) | Elo en Poisson/Dixon-Coles, walk-forward backtest, kalibratie | Reproduceerbare run (zelfde hash, zelfde uitkomst); rapport met alle slechte resultaten; vergelijking met een simpele baseline | 2b |
| **4 — Live dagoverzicht** | API en frontend-koppeling; echte fixtures in jouw tijdzone; prediction lock; uitslagkoppeling | Home toont echte wedstrijden van vandaag; lock is onwijzigbaar; DEMO-label alleen waar het nog klopt | 3 en hosting |
| **5 — Onderzoek en agents** | Audit na de wedstrijd, champion/challenger, AI-agents met kostenlog | Agentstatus komt uit echte runs; kosten per fixture gemeten | Claude API-sleutel |
| **6 — Forward test** | Minstens enkele maanden vergrendelde voorspellingen zonder inzet | Openbaar journaal; eerlijke evaluatie | tijd |
| **7 — Leden en betaling** | Accounts, RBAC, toegangscodes, betaling in testmodus, daarna live | Securitytests (RBAC, IDOR, hergebruik van codes, webhook-replay) groen; **juridische go** | juridisch en betaalprovider |

**Stopcriteria (blueprint p.43):** stoppen of herontwerpen bij onvoldoende datarechten, slechte dekking, geen verbetering boven de baseline, onhoudbare kosten, privacy- of securityproblemen, of een negatief juridisch oordeel.

---

## 7. Eerste twee weken: concreet

| Dag | Jij | Claude |
|---|---|---|
| 1 | Repo op privé zetten; beslissingen B1–B6 doorgeven | Branch reviewen en mergen zodra jij akkoord geeft |
| 2–3 | Sportmonks-proefaccount (of andere provider); sleutel via mijn formulier | StatsBomb Open Data-adapter en DB-schema bouwen (geen sleutel nodig) |
| 3–5 | Voorwaarden van de bronnen lezen; vragen aan de provider sturen (ik zet ze klaar) | Providerproef draaien en veldmatrix opleveren |
| 6–10 | DB- en hostingaccounts | Ingest, data-quality gate, historische lading van één competitie |
| 10–14 | Rapport beoordelen | Eerste Elo/Poisson-backtest met het volledige rapport |

---

## 8. Beveiliging en repo-hygiëne

- **Deze repo is publiek.** Daardoor zijn je roadmap, prijzen, juridische overwegingen en de eisenlijst voor iedereen leesbaar. Advies: GitHub → Settings → Danger zone → *Change visibility* → **Private**. CI blijft werken.
- Geen sleutels in code of chat. `.env` staat in `.gitignore`, en CI draait een geheimen-scan (gitleaks).
- De frontend krijgt nooit een providersleutel; alleen `services/*` gebruikt die.
- Toegangsrechten worden altijd server-side gecontroleerd. Leden zien nooit adminfuncties, andere klantgegevens of het Private Bet Lab.
- Geen scraping zonder toestemming, geen Bet365-scraping, geen automatische inzet, geen bookmakeraccounts.
- Telegram blijft geblokkeerd tot rechten en toestemming er zijn.

---

## 9. Bijlagen in deze repo

| Bestand | Inhoud |
|---|---|
| `docs/qa/rtm.csv` | 262 eisen met status (T 118 · I 18 · P 57 · D 17 · N 40 · B 12) |
| `docs/qa/instructie_vs_blueprint.csv` | 7 afwijkingen tussen instructie en blueprint, met de gemaakte keuze |
| `docs/qa/paginakaart.csv`, `route_acceptance.csv` | Route-inventaris |
| `docs/qa/screens/` | Schermafbeeldingen (geen goedgekeurde pixelbaseline) |
| `packages/contracts/` | API-respons- en odds-schema |
| `apps/web/` → route `#dev` | Live overzicht van RTM, blockers, modelkaart en bronnenregister in de app |
