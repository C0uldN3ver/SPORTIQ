"""Walk-forward backtest (blueprint p.28).

Per speeldag d: train uitsluitend op wedstrijden vóór d, voorspel alle wedstrijden op d met alle
modellen, vergrendel de voorspellingen en werk daarna pas de uitslagen bij. Alle modellen krijgen
exact dezelfde wedstrijdset en cutoff. Wedstrijden waarvoor een ploeg minder dan `min_matches`
eerdere wedstrijden heeft, krijgen geen voorspelling ('onvoldoende data') en tellen nergens mee.
"""
from __future__ import annotations

import hashlib
from dataclasses import dataclass, field
from datetime import datetime, time, timezone

import numpy as np
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db.models import Competition, Fixture, Result, Season, Team
from .elo import Elo, EloConfig
from .lock import ensure_model, evaluate, lock_prediction
from .metrics import OUT, brier, log_loss, outcome, rps
from .poisson import DIXON_COLES, POISSON, fit, summarize

BASELINE_ID = "basisfrequentie-1.0.0"
MODELS = [BASELINE_ID, "elo-1.0.0", POISSON.model_id, DIXON_COLES.model_id]
MISSING = ["line_ups", "xg", "blessures", "aftraptijd_utc"]
FIELDS_TOTAL = 7  # uitslag, datum, aftraptijd, line-ups, xG, blessures, odds  (zie quality.py)
COVERAGE = round(2 / FIELDS_TOTAL, 4)


@dataclass
class SeasonRun:
    season_id: str
    label: str
    dataset_hash: str
    n_fixtures: int
    n_insufficient: int
    n_void: int
    dates: list = field(default_factory=list)
    rows: list = field(default_factory=list)  # per voorspelde wedstrijd


def _season_matches(session: Session, season_id: str):
    q = (select(Fixture, Result).join(Result, Result.fixture_id == Fixture.id, isouter=True)
         .where(Fixture.season_id == season_id).order_by(Fixture.match_date, Fixture.id, Result.version))
    latest: dict[str, tuple] = {}
    for fx, res in session.execute(q):
        latest[fx.id] = (fx, res)  # hoogste versie wint (sortering)
    return sorted(latest.values(), key=lambda t: (t[0].match_date, t[0].id))


def dataset_hash(items) -> str:
    h = hashlib.sha256()
    for fx, res in items:
        score = f"{res.home_goals_90}-{res.away_goals_90}" if res else "-"
        h.update(f"{fx.id}|{fx.match_date}|{fx.home_team_id}|{fx.away_team_id}|{fx.status}|{score}\n".encode())
    return h.hexdigest()


def run_season(session: Session, season_id: str, *, min_matches: int = 5, persist: bool = True) -> SeasonRun:
    season = session.get(Season, season_id)
    items = _season_matches(session, season_id)
    dh = dataset_hash(items)
    names = {t.id: t.name for t in session.scalars(select(Team))}
    if persist:
        ensure_model(session, BASELINE_ID, "baseline", {"laplace": 1})
        ensure_model(session, "elo-1.0.0", "elo", EloConfig().__dict__)
        for c in (POISSON, DIXON_COLES):
            ensure_model(session, c.model_id, "poisson", {"dixon_coles": c.dixon_coles, "xi_per_day": c.xi_per_day,
                                                          "l2": c.l2})
    comp = session.get(Competition, season.competition_id)
    run = SeasonRun(season_id, f"{comp.name} {season.name}", dh, len(items), 0, 0)
    elo = Elo()
    played: dict[str, int] = {}
    train: list[tuple] = []  # (home, away, hg, ag, date)
    counts = np.ones(3)  # Laplace
    x0 = {POISSON.model_id: None, DIXON_COLES.model_id: None}
    dates = sorted({fx.match_date for fx, _ in items})
    for d in dates:
        today = [(fx, res) for fx, res in items if fx.match_date == d]
        cutoff = datetime.combine(d, time(0, 0), tzinfo=timezone.utc)
        cut_hash = hashlib.sha256(f"{dh}|{d.isoformat()}".encode()).hexdigest()
        eligible = []
        for fx, res in today:
            if fx.status in ("postponed", "cancelled") or res is None:
                run.n_void += 1
                continue
            if played.get(fx.home_team_id, 0) < min_matches or played.get(fx.away_team_id, 0) < min_matches:
                run.n_insufficient += 1
                continue
            eligible.append((fx, res))
        fits = {}
        if eligible:
            for cfg in (POISSON, DIXON_COLES):
                tr = [(h, a, hg, ag, (d - md).days) for h, a, hg, ag, md in train]
                f = fit(tr, cfg, x0[cfg.model_id])
                x0[cfg.model_id] = f.x
                fits[cfg.model_id] = f
        draw_rate = counts[1] / counts.sum()
        for fx, res in eligible:
            y = OUT[outcome(res.home_goals_90, res.away_goals_90)]
            preds = {BASELINE_ID: {"p": counts / counts.sum()},
                     "elo-1.0.0": {"p": elo.probs(fx.home_team_id, fx.away_team_id, draw_rate)}}
            for mid, f in fits.items():
                m = f.score_matrix(fx.home_team_id, fx.away_team_id)
                s = summarize(m)
                preds[mid] = {"p": s["p"], "matrix": m, "lambdas": f.lambdas(fx.home_team_id, fx.away_team_id),
                              "top": s["top"], "top_p": s["top_p"], "rest_mass": s["rest_mass"]}
            row = {"fixture_id": fx.id, "date": d, "home": names.get(fx.home_team_id), "away": names.get(fx.away_team_id),
                   "hg": res.home_goals_90, "ag": res.away_goals_90, "y": y, "preds": {}}
            for mid, pr in preds.items():
                p = np.round(np.asarray(pr["p"], dtype=float), 6)
                p = p / p.sum()
                entry = {"p": p}
                if "matrix" in pr:
                    m = pr["matrix"]
                    hg, ag = res.home_goals_90, res.away_goals_90
                    entry["ll_score"] = float(-np.log(max(m[hg, ag] / m.sum(), 1e-12))) if hg < m.shape[0] and ag < m.shape[1] else float(-np.log(1e-12))
                    entry["top_hit"] = pr["top"] == (hg, ag)
                    entry["top"], entry["top_p"] = pr["top"], pr["top_p"]
                if persist:
                    pred, _ = lock_prediction(
                        session, fixture_id=fx.id, model_id=mid, horizon="backtest", cutoff_at=cutoff,
                        dataset_hash=cut_hash, data_status="PARTIAL", coverage=COVERAGE, missing_fields=MISSING,
                        probs=p, lambdas=pr.get("lambdas"), top=pr.get("top"), top_p=pr.get("top_p"),
                        matrix=pr.get("matrix"), rest_mass=pr.get("rest_mass"),
                        explanation="Historische backtest op uitslagen; geen line-ups, xG of blessures beschikbaar.")
                    evaluate(session, pred, res)
                row["preds"][mid] = entry
            run.rows.append(row)
        for fx, res in today:  # pas na alle voorspellingen van deze dag de uitslagen verwerken
            if res is None or fx.status != "finished":
                continue
            elo.update(fx.home_team_id, fx.away_team_id, res.home_goals_90, res.away_goals_90)
            counts[OUT[outcome(res.home_goals_90, res.away_goals_90)]] += 1
            played[fx.home_team_id] = played.get(fx.home_team_id, 0) + 1
            played[fx.away_team_id] = played.get(fx.away_team_id, 0) + 1
            train.append((fx.home_team_id, fx.away_team_id, res.home_goals_90, res.away_goals_90, d))
    run.dates = dates
    return run


def score_rows(rows: list[dict], model_id: str) -> dict:
    if not rows:
        return {"n": 0}
    p = np.array([r["preds"][model_id]["p"] for r in rows])
    y = np.array([r["y"] for r in rows])
    out = {"n": len(rows), "brier": float(brier(p, y).mean()), "log_loss": float(log_loss(p, y).mean()),
           "rps": float(rps(p, y).mean()), "accuracy": float((p.argmax(axis=1) == y).mean())}
    if "ll_score" in rows[0]["preds"][model_id]:
        out["log_loss_score"] = float(np.mean([r["preds"][model_id]["ll_score"] for r in rows]))
        out["top_score_hit"] = float(np.mean([r["preds"][model_id]["top_hit"] for r in rows]))
    return out
