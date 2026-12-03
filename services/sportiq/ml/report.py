"""Evaluatie- en datadekkingsrapporten. Toont alle resultaten, ook de slechte; geen selectieve slices."""
from __future__ import annotations

import json
from datetime import date
from pathlib import Path

import numpy as np
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..db.models import Competition, Fixture, IngestRun, QualityIssue, Result, Season, Source
from .backtest import BASELINE_ID, MODELS, run_season, score_rows
from .metrics import calibration, paired_bootstrap

LABEL = {BASELINE_ID: "Basisfrequentie", "elo-1.0.0": "Elo", "poisson-1.0.0": "Poisson",
         "dixon-coles-1.0.0": "Dixon-Coles"}


def _f(x, d=4):
    return "–" if x is None else f"{x:.{d}f}"


def _pct(x):
    return "–" if x is None else f"{100 * x:.1f}%"


def eligible_seasons(session: Session) -> tuple[list[Season], list[tuple[Season, str]]]:
    ok, skipped = [], []
    for season in session.scalars(select(Season)):
        n = session.scalar(select(func.count()).select_from(Fixture).where(Fixture.season_id == season.id))
        exp = season.expected_fixtures
        if exp and n < 0.5 * exp:
            skipped.append((season, f"{n} van {exp} wedstrijden aanwezig: kwaliteitsgate INSUFFICIENT_COVERAGE"))
        else:
            ok.append(season)
    return ok, skipped


def _label(session: Session, season: Season) -> str:
    return f"{session.get(Competition, season.competition_id).name} {season.name}"


def run_and_report(session: Session, *, min_matches: int = 5, out_dir: Path) -> dict:
    seasons, skipped = eligible_seasons(session)
    seasons.sort(key=lambda s: _label(session, s))
    runs = [run_season(session, s.id, min_matches=min_matches) for s in seasons]
    all_rows = [r for run in runs for r in run.rows]
    res: dict = {"generated": date.today().isoformat(), "min_matches": min_matches, "brier_conventie":
                 "gemiddelde som (p-y)^2 over thuis/gelijk/uit (0–2)", "seasons": [], "overall": {}, "comparisons": [],
                 "calibration": {}, "skipped": [(_label(session, s), why) for s, why in skipped]}
    for run in runs:
        half = run.dates[len(run.dates) // 2] if run.dates else None
        first = [r for r in run.rows if r["date"] < half]
        second = [r for r in run.rows if r["date"] >= half]
        res["seasons"].append({"label": run.label, "dataset_hash": run.dataset_hash, "fixtures": run.n_fixtures,
                               "predicted": len(run.rows), "insufficient": run.n_insufficient, "void": run.n_void,
                               "models": {m: score_rows(run.rows, m) for m in MODELS},
                               "first_half": {m: score_rows(first, m) for m in MODELS},
                               "second_half": {m: score_rows(second, m) for m in MODELS}})
    res["overall"] = {m: score_rows(all_rows, m) for m in MODELS}
    y = np.array([r["y"] for r in all_rows])
    ll = {m: -np.log(np.clip(np.array([r["preds"][m]["p"][r["y"]] for r in all_rows]), 1e-12, 1)) for m in MODELS}
    for a, b in [("dixon-coles-1.0.0", BASELINE_ID), ("elo-1.0.0", BASELINE_ID), ("dixon-coles-1.0.0", "elo-1.0.0"),
                 ("dixon-coles-1.0.0", "poisson-1.0.0")]:
        mean, lo, hi = paired_bootstrap(ll[a], ll[b])
        res["comparisons"].append({"a": a, "b": b, "diff": mean, "lo": lo, "hi": hi})
    for m in MODELS:
        p = np.array([r["preds"][m]["p"] for r in all_rows])
        rows, ece = calibration(p, y)
        res["calibration"][m] = {"ece": ece, "bins": rows}
    obs = np.bincount(y, minlength=3) / len(y)
    res["observed"] = {"H": float(obs[0]), "D": float(obs[1]), "A": float(obs[2]), "n": int(len(y))}
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "evaluatie-statsbomb-2015-16.json").write_text(json.dumps(res, indent=1, ensure_ascii=False, default=str))
    (out_dir / "evaluatie-statsbomb-2015-16.md").write_text(_markdown(res))
    res["summary"] = {"voorspeld": len(all_rows), "overall": {LABEL[m]: {k: round(v, 4) for k, v in res["overall"][m].items()
                                                                       if isinstance(v, float)} for m in MODELS}}
    return res


def _verdict(c: dict) -> str:
    a, b = LABEL[c["a"]], LABEL[c["b"]]
    if c["hi"] < 0:
        return f"{a} is beter dan {b} (interval geheel onder nul)."
    if c["lo"] > 0:
        return f"{a} is slechter dan {b} (interval geheel boven nul)."
    return f"Geen aantoonbaar verschil tussen {a} en {b} (interval bevat nul)."


def _markdown(r: dict) -> str:
    L = []
    o = r["overall"]
    L += ["# Evaluatierapport: walk-forward backtest StatsBomb 2015/16", "",
          f"Gegenereerd op {r['generated']} met `sportiq backtest`. Data: **StatsBomb Open Data** (Hudl), uitsluitend "
          "onderzoeksgebruik; bij publicatie bronvermelding StatsBomb + logo verplicht. Commercieel gebruik is niet bevestigd.", "",
          "## Conclusie", ""]
    best = min((m for m in MODELS), key=lambda m: o[m]["log_loss"])
    L.append(f"- Over {o[BASELINE_ID]['n']} voorspelde wedstrijden heeft **{LABEL[best]}** de laagste log loss "
             f"({_f(o[best]['log_loss'])}). Ter vergelijking: de basisfrequentie haalt {_f(o[BASELINE_ID]['log_loss'])}.")
    for c in r["comparisons"]:
        L.append(f"- Log loss {LABEL[c['a']]} min {LABEL[c['b']]}: {_f(c['diff'])} (95%-bootstrap {_f(c['lo'])} tot {_f(c['hi'])}). {_verdict(c)}")
    L += ["- Dit is **één seizoen per competitie**, met een koude start (geen vorig seizoen). Dat benadeelt Elo en de "
          "Poisson-modellen vroeg in het seizoen. Het is geen bewijs van een voordeel in de praktijk en zegt niets over winst.",
          "- De modelparameters (K, thuisvoordeel, ξ, L2-straf, minimaal 5 wedstrijden) zijn vooraf vastgezet en niet op deze "
          "data afgestemd; afstemmen op dezelfde wedstrijden zou de uitkomst te mooi maken.",
          "- Het model gebruikt alleen uitslagen. Line-ups, xG, blessures en odds ontbreken; elke voorspelling heeft daarom status PARTIAL.",
          "", "## Opzet", "",
          f"- Per speeldag: trainen op alle wedstrijden **vóór** die datum, voorspellen, vergrendelen, daarna pas de uitslag verwerken.",
          f"- Een wedstrijd krijgt alleen een voorspelling als beide ploegen minstens {r['min_matches']} eerdere wedstrijden hebben; "
          "anders 'onvoldoende data' en die wedstrijd telt voor geen enkel model mee. Alle modellen krijgen dezelfde wedstrijden.",
          f"- Brier-conventie: {r['brier_conventie']}. Log loss: natuurlijke logaritme. RPS: geordend thuis < gelijk < uit.",
          "- Modellen: basisfrequentie (thuis/gelijk/uit-verdeling in de competitie tot dan, Laplace-afgevlakt); Elo (start 1500, K=20, "
          "thuisvoordeel 60); Poisson (aanval/verdediging/thuisvoordeel, gelijke gewichten); Dixon-Coles (idem plus lage-scorecorrectie ρ "
          "en tijdsgewicht ξ = 0,0019 per dag).", "",
          "## Totaal", "", "| Model | n | Brier | Log loss 1X2 | RPS | Accuracy | Log loss exacte score | Top-score juist |",
          "|---|---:|---:|---:|---:|---:|---:|---:|"]
    for m in MODELS:
        x = o[m]
        L.append(f"| {LABEL[m]} | {x['n']} | {_f(x['brier'])} | {_f(x['log_loss'])} | {_f(x['rps'])} | {_pct(x['accuracy'])} | "
                 f"{_f(x.get('log_loss_score'))} | {_pct(x.get('top_score_hit'))} |")
    ob = r["observed"]
    L += ["", f"Werkelijke verdeling: thuis {_pct(ob['H'])}, gelijk {_pct(ob['D'])}, uit {_pct(ob['A'])} (n = {ob['n']}).", "",
          "## Per competitie en periode", ""]
    for s in r["seasons"]:
        L += [f"### {s['label']}", "",
              f"{s['fixtures']} wedstrijden, {s['predicted']} voorspeld, {s['insufficient']} onvoldoende data, {s['void']} vervallen. "
              f"Dataset-hash `{s['dataset_hash'][:16]}…`", "",
              "| Model | Brier | Log loss | Accuracy | Log loss 1e helft | Log loss 2e helft |", "|---|---:|---:|---:|---:|---:|"]
        for m in MODELS:
            a, f1, f2 = s["models"][m], s["first_half"][m], s["second_half"][m]
            L.append(f"| {LABEL[m]} | {_f(a.get('brier'))} | {_f(a.get('log_loss'))} | {_pct(a.get('accuracy'))} | "
                     f"{_f(f1.get('log_loss'))} | {_f(f2.get('log_loss'))} |")
        L.append("")
    L += ["## Kalibratie", "", "Alle drie de uitkomstkansen samen, per kansklasse. Goed gekalibreerd = waargenomen frequentie "
          "binnen het 95%-interval rond de gemiddelde kans.", ""]
    for m in MODELS:
        c = r["calibration"][m]
        L += [f"### {LABEL[m]} (ECE {_f(c['ece'])})", "", "| Kansklasse | n | Gem. kans | Waargenomen | 95%-interval |",
              "|---|---:|---:|---:|---|"]
        for b in c["bins"]:
            L.append(f"| {b['bin']} | {b['n']} | {_pct(b['gem_kans'])} | {_pct(b['waargenomen'])} | {_pct(b['ci_laag'])} – {_pct(b['ci_hoog'])} |")
        L.append("")
    if r["skipped"]:
        L += ["## Niet meegenomen", ""] + [f"- {lab}: {why}" for lab, why in r["skipped"]] + [""]
    L += ["## Reproduceren", "", "```bash", "sportiq db-upgrade", "sportiq ingest --preset statsbomb-2015-16",
          "sportiq backtest", "```", "", "Dezelfde data geeft dezelfde dataset-hashes en dezelfde cijfers. Bij een tweede run worden "
          "de vergrendelde voorspellingen vergeleken; elke afwijking stopt de run met een reproduceerbaarheidsfout."]
    return "\n".join(L) + "\n"


def coverage_report(session: Session, out_dir: Path) -> Path:
    L = ["# Datadekkingsrapport", "", f"Gegenereerd op {date.today().isoformat()} met `sportiq coverage`.", "",
         "## Bronnen", "", "| Bron | Rechtenstatus | Licentie | Gecontroleerd |", "|---|---|---|---|"]
    for s in session.scalars(select(Source)):
        L.append(f"| {s.name} | {s.rights_status} | {s.licence} | {s.checked_at or '–'} |")
    L += ["", "## Seizoenen", "", "| Competitie | Seizoen | Wedstrijden | Verwacht | Dekking | Met uitslag |",
          "|---|---|---:|---:|---:|---:|"]
    for season in sorted(session.scalars(select(Season)), key=lambda s: _label(session, s)):
        n = session.scalar(select(func.count()).select_from(Fixture).where(Fixture.season_id == season.id))
        nr = session.scalar(select(func.count(func.distinct(Result.fixture_id))).join(Fixture, Fixture.id == Result.fixture_id)
                            .where(Fixture.season_id == season.id))
        exp = season.expected_fixtures
        comp = session.get(Competition, season.competition_id).name
        L.append(f"| {comp} | {season.name} | {n} | {exp or '–'} | {_pct(n / exp) if exp else '–'} | {nr} |")
    L += ["", "## Velden", "", "| Veld | Beschikbaar | Toelichting |", "|---|---|---|",
          "| Uitslag na 90 minuten | ja | Uit de bron. |", "| Wedstrijddatum | ja | Uit de bron. |",
          "| Aftraptijd (UTC) | nee | Tijdzone in de bron is inconsistent; alleen de datum wordt gebruikt. |",
          "| Line-ups | nee | Beschikbaar in StatsBomb, nog niet opgehaald. |",
          "| xG | nee | Afleidbaar uit StatsBomb-events (~3 MB per wedstrijd), nog niet opgehaald. |",
          "| Blessures | nee | Niet in deze bron. |", "| Odds | nee | Niet in deze bron; aparte licentie nodig. |", "",
          "## Kwaliteitsmeldingen (laatste run per seizoen)", "", "| Ernst | Code | Aantal |", "|---|---|---:|"]
    latest = {}
    for run in session.scalars(select(IngestRun).where(IngestRun.status == "completed").order_by(IngestRun.started_at)):
        latest[json.dumps(run.params, sort_keys=True)] = run.id
    q = (select(QualityIssue.severity, QualityIssue.code, func.count()).where(QualityIssue.ingest_run_id.in_(latest.values()))
         .group_by(QualityIssue.severity, QualityIssue.code).order_by(QualityIssue.severity, QualityIssue.code))
    for sev, code, n in session.execute(q):
        L.append(f"| {sev} | {code} | {n} |")
    out_dir.mkdir(parents=True, exist_ok=True)
    path = out_dir / "datadekking.md"
    path.write_text("\n".join(L) + "\n")
    return path
