"""Ingest-run: idempotent. Een tweede run met dezelfde data maakt geen nieuwe records aan."""
from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db.models import (Competition, Fixture, IngestRun, ProviderMapping, QualityIssue, Result, Season, Source,
                         Team)
from .base import NormFixture, NormTeam, Provider, SourceInfo
from .quality import run_gate


def ensure_source(session: Session, info: SourceInfo) -> Source:
    src = session.get(Source, info.id)
    if src is None:
        src = Source(id=info.id)
        session.add(src)
    src.name, src.url, src.licence = info.name, info.url, info.licence
    src.rights_status, src.attribution, src.checked_at = info.rights_status, info.attribution, info.checked_at
    session.flush()
    return src


def _mapped(session: Session, etype: str, source_id: str, pid: str) -> str | None:
    return session.scalar(select(ProviderMapping.entity_id).where(
        ProviderMapping.entity_type == etype, ProviderMapping.source_id == source_id, ProviderMapping.provider_id == pid))


def _map(session: Session, etype: str, source_id: str, pid: str, entity_id: str) -> None:
    session.add(ProviderMapping(entity_type=etype, entity_id=entity_id, source_id=source_id, provider_id=pid))


def _team(session: Session, source_id: str, t: NormTeam, counts: dict) -> str:
    tid = _mapped(session, "team", source_id, t.provider_id)
    if tid:
        return tid
    team = Team(name=t.name, country=t.country)
    session.add(team)
    session.flush()
    _map(session, "team", source_id, t.provider_id, team.id)
    counts["teams_created"] = counts.get("teams_created", 0) + 1
    return team.id


def _fixture(session: Session, source_id: str, season_id: str, f: NormFixture, counts: dict) -> None:
    fid = _mapped(session, "fixture", source_id, f.provider_id)
    home, away = _team(session, source_id, f.home, counts), _team(session, source_id, f.away, counts)
    if fid is None:
        fx = Fixture(season_id=season_id, home_team_id=home, away_team_id=away, match_date=f.match_date,
                     kickoff_utc=f.kickoff_utc, kickoff_raw=f.kickoff_raw, kickoff_tz_status=f.kickoff_tz_status,
                     matchweek=f.matchweek, status=f.status, venue=f.venue, source_id=source_id)
        session.add(fx)
        session.flush()
        _map(session, "fixture", source_id, f.provider_id, fx.id)
        counts["fixtures_created"] = counts.get("fixtures_created", 0) + 1
    else:
        fx = session.get(Fixture, fid)
        changed = (fx.status, fx.match_date) != (f.status, f.match_date)
        fx.status, fx.match_date = f.status, f.match_date
        counts["fixtures_updated" if changed else "fixtures_unchanged"] = counts.get(
            "fixtures_updated" if changed else "fixtures_unchanged", 0) + 1
    if f.status == "finished" and f.home_goals is not None and f.away_goals is not None:
        last = session.scalars(select(Result).where(Result.fixture_id == fx.id).order_by(Result.version.desc())).first()
        if last is None or (last.home_goals_90, last.away_goals_90) != (f.home_goals, f.away_goals):
            session.add(Result(fixture_id=fx.id, home_goals_90=f.home_goals, away_goals_90=f.away_goals,
                               version=(last.version + 1) if last else 1, source_id=source_id))
            counts["results_created" if last is None else "results_corrected"] = counts.get(
                "results_created" if last is None else "results_corrected", 0) + 1


def ingest_season(session: Session, provider: Provider, competition_id: str, season_id: str) -> IngestRun:
    src = ensure_source(session, provider.source)
    run = IngestRun(source_id=src.id, job="season", params={"competition": competition_id, "season": season_id})
    session.add(run)
    session.flush()
    try:
        ns = provider.season(competition_id, season_id, session=session, run_id=run.id)
        gate = run_gate(ns)
        cid = _mapped(session, "competition", src.id, ns.competition_provider_id)
        if cid is None:
            comp = Competition(name=ns.competition_name, country=ns.country, gender=ns.gender)
            session.add(comp)
            session.flush()
            _map(session, "competition", src.id, ns.competition_provider_id, comp.id)
            cid = comp.id
        spid = f"{ns.competition_provider_id}/{ns.season_provider_id}"
        sid = _mapped(session, "season", src.id, spid)
        dates = [f.match_date for f in gate.accepted if f.match_date]
        if sid is None:
            season = Season(competition_id=cid, name=ns.season_name)
            session.add(season)
            session.flush()
            _map(session, "season", src.id, spid, season.id)
            sid = season.id
        season = session.get(Season, sid)
        season.start_date, season.end_date = (min(dates), max(dates)) if dates else (None, None)
        season.expected_fixtures = gate.coverage.get("expected_fixtures")
        counts: dict = {}
        for f in gate.accepted:
            _fixture(session, src.id, sid, f, counts)
        for i in gate.issues:
            session.add(QualityIssue(ingest_run_id=run.id, severity=i.severity, code=i.code, entity=i.entity, message=i.message))
        counts.update({"accepted": len(gate.accepted), "rejected": len(gate.rejected), "critical_issues": gate.critical,
                       "coverage": gate.coverage, "season_id": sid})
        run.counts, run.status = counts, "completed"
    except Exception as e:  # fout vastleggen, nooit stil doorgaan
        run.status, run.error = "error", f"{type(e).__name__}: {e}"
        raise
    finally:
        run.finished_at = datetime.now(timezone.utc)
        session.flush()
    return run
