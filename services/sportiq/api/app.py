"""Read-only SPORTIQ API (blueprint p.35). Schema van de analyse-respons: packages/contracts/fixture-analysis.schema.json.
Geen sleutels, geen schrijfacties, geen accounts (fase 8)."""
from __future__ import annotations

import json
from datetime import date, datetime, timezone

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from .. import __version__
from ..config import REPO_ROOT, cors_origins
from ..db.models import (Competition, Fixture, ModelVersion, Prediction, ProviderMapping, Result, Season, Source,
                         Team)
from ..db.session import session_factory

SCHEMA_VERSION = "2026-12-03"
DEFAULT_MODEL = "elo-1.0.0"  # beste log loss in de backtest van 2026-12-03; zie docs/rapporten

app = FastAPI(title="SPORTIQ API", version=__version__,
              description="Read-only onderzoeks-API. Elke respons draagt een datastatus; geen live data zonder echte providerrespons.")
app.add_middleware(CORSMiddleware, allow_origins=cors_origins(), allow_methods=["GET"], allow_headers=["*"])


def db():
    s = session_factory()()
    try:
        yield s
    finally:
        s.close()


def _latest_result(s: Session, fixture_id: str) -> Result | None:
    return s.scalars(select(Result).where(Result.fixture_id == fixture_id).order_by(Result.version.desc())).first()


def _fixture_out(s: Session, f: Fixture) -> dict:
    r = _latest_result(s, f.id)
    season = s.get(Season, f.season_id)
    return {"id": f.id, "date": f.match_date.isoformat(), "kickoff_utc": f.kickoff_utc.isoformat() if f.kickoff_utc else None,
            "kickoff_tz_status": f.kickoff_tz_status, "status": f.status, "matchweek": f.matchweek,
            "competition": s.get(Competition, season.competition_id).name, "season": season.name,
            "home": {"id": f.home_team_id, "name": s.get(Team, f.home_team_id).name},
            "away": {"id": f.away_team_id, "name": s.get(Team, f.away_team_id).name},
            "result": {"home": r.home_goals_90, "away": r.away_goals_90, "version": r.version} if r else None,
            "source_id": f.source_id}


@app.get("/health")
def health(s: Session = Depends(db)):
    s.execute(text("select 1"))
    return {"status": "ok", "version": __version__}


@app.get("/v1/sources")
def sources(s: Session = Depends(db)):
    return [{"id": x.id, "name": x.name, "url": x.url, "licence": x.licence, "rights_status": x.rights_status,
             "attribution": x.attribution, "checked_at": x.checked_at.isoformat() if x.checked_at else None}
            for x in s.scalars(select(Source))]


@app.get("/v1/competitions")
def competitions(s: Session = Depends(db)):
    out = []
    for season in s.scalars(select(Season)):
        n = s.scalar(select(func.count()).select_from(Fixture).where(Fixture.season_id == season.id))
        out.append({"season_id": season.id, "competition": s.get(Competition, season.competition_id).name,
                    "season": season.name, "fixtures": n, "expected_fixtures": season.expected_fixtures,
                    "start_date": season.start_date.isoformat() if season.start_date else None,
                    "end_date": season.end_date.isoformat() if season.end_date else None})
    return sorted(out, key=lambda x: (x["competition"], x["season"]))


@app.get("/v1/fixtures")
def fixtures(s: Session = Depends(db), on: date | None = Query(None, alias="date"), season_id: str | None = None,
             status: str | None = None, limit: int = Query(50, le=500), offset: int = 0):
    q = select(Fixture)
    if on:
        q = q.where(Fixture.match_date == on)
    if season_id:
        q = q.where(Fixture.season_id == season_id)
    if status:
        q = q.where(Fixture.status == status)
    q = q.order_by(Fixture.match_date, Fixture.id).limit(limit).offset(offset)
    return [_fixture_out(s, f) for f in s.scalars(q)]


@app.get("/v1/fixtures/{fixture_id}")
def fixture(fixture_id: str, s: Session = Depends(db)):
    f = s.get(Fixture, fixture_id)
    if f is None:
        raise HTTPException(404, "Onbekende wedstrijd")
    return _fixture_out(s, f)


@app.get("/v1/fixtures/{fixture_id}/analysis")
def analysis(fixture_id: str, model: str = DEFAULT_MODEL, horizon: str | None = None, s: Session = Depends(db)):
    f = s.get(Fixture, fixture_id)
    if f is None:
        raise HTTPException(404, "Onbekende wedstrijd")
    q = select(Prediction).where(Prediction.fixture_id == fixture_id, Prediction.model_id == model)
    if horizon:
        q = q.where(Prediction.horizon == horizon)
    p = s.scalars(q.order_by(Prediction.locked_at.desc())).first()
    pid = s.scalar(select(ProviderMapping.provider_id).where(ProviderMapping.entity_type == "fixture",
                                                             ProviderMapping.entity_id == fixture_id))
    base = {"schema_version": SCHEMA_VERSION, "fixture_id": fixture_id,
            "kickoff_utc": f.kickoff_utc.isoformat() if f.kickoff_utc else None, "match_date": f.match_date.isoformat(),
            "source_refs": [f"{f.source_id}:{pid}"] if pid else [f.source_id], "model_version": model}
    if p is None:
        code = "FIXTURE_POSTPONED" if f.status in ("postponed", "cancelled") else "INSUFFICIENT_DATA"
        return {**base, "entity_id": f"none:{fixture_id}", "as_of": datetime.now(timezone.utc).isoformat(), "data_status": "PARTIAL",
                "dataset_hash": "", "coverage": 0.0, "missing_fields": ["voorspelling"], "probabilities_1x2": None,
                "top_score": None, "lambda_home": None, "lambda_away": None,
                "explanation": "Geen voorspelling: " + ("wedstrijd uitgesteld of afgelast, telt niet mee."
                                                        if code == "FIXTURE_POSTPONED" else
                                                        "onvoldoende eerdere wedstrijden om betrouwbaar te rekenen."),
                "locked": False, "error_code": code}
    return {**base, "entity_id": p.id, "as_of": p.cutoff_at.isoformat(), "data_status": p.data_status,
            "dataset_hash": p.dataset_hash, "coverage": p.coverage, "missing_fields": p.missing_fields,
            "probabilities_1x2": [p.p_home, p.p_draw, p.p_away],
            "top_score": {"home": p.top_home, "away": p.top_away, "p": p.top_p} if p.top_home is not None else None,
            "lambda_home": p.lambda_home, "lambda_away": p.lambda_away, "explanation": p.explanation,
            "locked": True, "error_code": None}


@app.get("/v1/predictions")
def predictions(fixture_id: str, s: Session = Depends(db)):
    return [{"id": p.id, "model": p.model_id, "horizon": p.horizon, "cutoff_at": p.cutoff_at.isoformat(),
             "locked_at": p.locked_at.isoformat(), "probabilities_1x2": [p.p_home, p.p_draw, p.p_away],
             "data_status": p.data_status, "dataset_hash": p.dataset_hash}
            for p in s.scalars(select(Prediction).where(Prediction.fixture_id == fixture_id).order_by(Prediction.model_id))]


@app.get("/v1/models")
def models(s: Session = Depends(db)):
    return [{"id": m.id, "family": m.family, "params": m.params, "status": m.status} for m in s.scalars(select(ModelVersion))]


@app.get("/v1/reports/backtest")
def backtest_report():
    path = REPO_ROOT / "docs" / "rapporten" / "evaluatie-statsbomb-2015-16.json"
    if not path.exists():
        raise HTTPException(404, "Nog geen backtest gedraaid")
    return json.loads(path.read_text())
