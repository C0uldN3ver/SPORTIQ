"""Datamodel volgens blueprint p.15 ("Football Memory").

Principes:
- Interne UUID's; provider-ID's alleen via provider_mappings.
- Tijd in UTC. Waar de bron geen betrouwbare tijdzone geeft, blijft kickoff_utc leeg en staat
  kickoff_tz_status op 'onbekend' (nooit gokken).
- Correcties zijn nieuwe records. Vergrendelde voorspellingen worden nooit gewijzigd of verwijderd
  (zie sportiq.db.immutability en de Postgres-trigger in de migratie).
"""
from __future__ import annotations

import uuid
from datetime import date, datetime, timezone

from sqlalchemy import (JSON, Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text,
                        UniqueConstraint, Index)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


def new_id() -> str:
    return str(uuid.uuid4())


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Base(DeclarativeBase):
    pass


# ---------------------------------------------------------------- bronnen en provenance
class Source(Base):
    """source_registry: elke bron met rechtenstatus. Een bron zonder bevestigde rechten mag niet
    commercieel getoond worden."""
    __tablename__ = "sources"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)  # bijv. 'statsbomb-open-data'
    name: Mapped[str] = mapped_column(String(200))
    url: Mapped[str] = mapped_column(String(500))
    licence: Mapped[str] = mapped_column(Text)
    rights_status: Mapped[str] = mapped_column(String(32))  # research_only | commercial_confirmed | unknown | blocked
    attribution: Mapped[str | None] = mapped_column(Text, nullable=True)
    checked_at: Mapped[date | None] = mapped_column(Date, nullable=True)


class RawSnapshot(Base):
    """Ruwe respons zoals ontvangen, met checksum. Wordt nooit aangepast."""
    __tablename__ = "raw_snapshots"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    source_id: Mapped[str] = mapped_column(ForeignKey("sources.id"))
    uri: Mapped[str] = mapped_column(String(500))
    fetched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    sha256: Mapped[str] = mapped_column(String(64))
    n_bytes: Mapped[int] = mapped_column(Integer)
    path: Mapped[str] = mapped_column(String(500))
    ingest_run_id: Mapped[str | None] = mapped_column(ForeignKey("ingest_runs.id"), nullable=True)
    __table_args__ = (Index("ix_raw_sha", "sha256"),)


class IngestRun(Base):
    __tablename__ = "ingest_runs"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    source_id: Mapped[str] = mapped_column(ForeignKey("sources.id"))
    job: Mapped[str] = mapped_column(String(100))
    params: Mapped[dict] = mapped_column(JSON, default=dict)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    status: Mapped[str] = mapped_column(String(16), default="running")  # running | completed | error
    counts: Mapped[dict] = mapped_column(JSON, default=dict)
    error: Mapped[str | None] = mapped_column(Text, nullable=True)


class QualityIssue(Base):
    __tablename__ = "quality_issues"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    ingest_run_id: Mapped[str] = mapped_column(ForeignKey("ingest_runs.id"))
    severity: Mapped[str] = mapped_column(String(8))  # critical | warn | info
    code: Mapped[str] = mapped_column(String(64))
    entity: Mapped[str | None] = mapped_column(String(100), nullable=True)
    message: Mapped[str] = mapped_column(Text)


class ProviderMapping(Base):
    """Koppelt een interne UUID aan het ID dat een provider gebruikt."""
    __tablename__ = "provider_mappings"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    entity_type: Mapped[str] = mapped_column(String(32))  # competition | season | team | fixture | player | manager
    entity_id: Mapped[str] = mapped_column(String(36))
    source_id: Mapped[str] = mapped_column(ForeignKey("sources.id"))
    provider_id: Mapped[str] = mapped_column(String(100))
    __table_args__ = (UniqueConstraint("entity_type", "source_id", "provider_id", name="uq_mapping"),)


# ---------------------------------------------------------------- competities, teams, personen
class Competition(Base):
    __tablename__ = "competitions"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    name: Mapped[str] = mapped_column(String(200))
    country: Mapped[str | None] = mapped_column(String(100), nullable=True)
    gender: Mapped[str | None] = mapped_column(String(16), nullable=True)


class Season(Base):
    __tablename__ = "seasons"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    competition_id: Mapped[str] = mapped_column(ForeignKey("competitions.id"))
    name: Mapped[str] = mapped_column(String(32))
    start_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    expected_fixtures: Mapped[int | None] = mapped_column(Integer, nullable=True)


class Team(Base):
    __tablename__ = "teams"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    name: Mapped[str] = mapped_column(String(200))
    country: Mapped[str | None] = mapped_column(String(100), nullable=True)


class Player(Base):
    __tablename__ = "players"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    name: Mapped[str] = mapped_column(String(200))
    birth_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    country: Mapped[str | None] = mapped_column(String(100), nullable=True)


class Manager(Base):
    __tablename__ = "managers"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    name: Mapped[str] = mapped_column(String(200))
    birth_date: Mapped[date | None] = mapped_column(Date, nullable=True)


class Affiliation(Base):
    """Speler of trainer bij een club, met geldigheidsinterval."""
    __tablename__ = "affiliations"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    person_type: Mapped[str] = mapped_column(String(16))  # player | manager
    person_id: Mapped[str] = mapped_column(String(36))
    team_id: Mapped[str] = mapped_column(ForeignKey("teams.id"))
    role: Mapped[str | None] = mapped_column(String(64), nullable=True)
    valid_from: Mapped[date | None] = mapped_column(Date, nullable=True)
    valid_to: Mapped[date | None] = mapped_column(Date, nullable=True)
    source_id: Mapped[str] = mapped_column(ForeignKey("sources.id"))


# ---------------------------------------------------------------- wedstrijden
class Fixture(Base):
    __tablename__ = "fixtures"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    season_id: Mapped[str] = mapped_column(ForeignKey("seasons.id"))
    home_team_id: Mapped[str] = mapped_column(ForeignKey("teams.id"))
    away_team_id: Mapped[str] = mapped_column(ForeignKey("teams.id"))
    match_date: Mapped[date] = mapped_column(Date)
    kickoff_utc: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    kickoff_raw: Mapped[str | None] = mapped_column(String(32), nullable=True)
    kickoff_tz_status: Mapped[str] = mapped_column(String(16), default="onbekend")  # bevestigd | onbekend
    matchweek: Mapped[int | None] = mapped_column(Integer, nullable=True)
    status: Mapped[str] = mapped_column(String(16), default="scheduled")  # scheduled | finished | postponed | cancelled
    venue: Mapped[str | None] = mapped_column(String(200), nullable=True)
    source_id: Mapped[str] = mapped_column(ForeignKey("sources.id"))
    available_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    ingested_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    season: Mapped[Season] = relationship()
    home_team: Mapped[Team] = relationship(foreign_keys=[home_team_id])
    away_team: Mapped[Team] = relationship(foreign_keys=[away_team_id])
    __table_args__ = (Index("ix_fixture_date", "match_date"),)


class Result(Base):
    """Officiële uitslag na 90 minuten. Correcties worden nieuwe records met een hogere version."""
    __tablename__ = "results"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    fixture_id: Mapped[str] = mapped_column(ForeignKey("fixtures.id"))
    home_goals_90: Mapped[int] = mapped_column(Integer)
    away_goals_90: Mapped[int] = mapped_column(Integer)
    decided_by: Mapped[str] = mapped_column(String(16), default="regular")  # regular | extra_time | penalties
    version: Mapped[int] = mapped_column(Integer, default=1)
    source_id: Mapped[str] = mapped_column(ForeignKey("sources.id"))
    recorded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    __table_args__ = (UniqueConstraint("fixture_id", "version", name="uq_result_version"),)


class Lineup(Base):
    __tablename__ = "lineups"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    fixture_id: Mapped[str] = mapped_column(ForeignKey("fixtures.id"))
    team_id: Mapped[str] = mapped_column(ForeignKey("teams.id"))
    player_id: Mapped[str] = mapped_column(ForeignKey("players.id"))
    status: Mapped[str] = mapped_column(String(16))  # verwacht | bevestigd | onbekend
    position: Mapped[str | None] = mapped_column(String(32), nullable=True)
    minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    source_id: Mapped[str] = mapped_column(ForeignKey("sources.id"))
    observed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Observation(Base):
    """Losse waarneming met tijdgebonden waarheid: wanneer gebeurde het, wanneer was het bekend,
    wanneer haalde SPORTIQ het binnen."""
    __tablename__ = "observations"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    entity_type: Mapped[str] = mapped_column(String(32))
    entity_id: Mapped[str] = mapped_column(String(36))
    kind: Mapped[str] = mapped_column(String(64))
    value: Mapped[dict] = mapped_column(JSON)
    source_id: Mapped[str] = mapped_column(ForeignKey("sources.id"))
    event_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    available_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    ingested_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    quality: Mapped[str | None] = mapped_column(String(16), nullable=True)


# ---------------------------------------------------------------- modellen en voorspellingen
class ModelVersion(Base):
    __tablename__ = "model_registry"
    id: Mapped[str] = mapped_column(String(100), primary_key=True)  # bijv. 'dixon-coles-1.0.0'
    family: Mapped[str] = mapped_column(String(32))
    params: Mapped[dict] = mapped_column(JSON, default=dict)
    code_ref: Mapped[str | None] = mapped_column(String(100), nullable=True)
    status: Mapped[str] = mapped_column(String(16), default="challenger")  # champion | challenger | retired
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class FeatureSnapshot(Base):
    __tablename__ = "feature_snapshots"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    fixture_id: Mapped[str] = mapped_column(ForeignKey("fixtures.id"))
    cutoff_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    schema_version: Mapped[str] = mapped_column(String(32))
    values: Mapped[dict] = mapped_column(JSON)
    missing_fields: Mapped[list] = mapped_column(JSON, default=list)
    source_hashes: Mapped[list] = mapped_column(JSON, default=list)


class Prediction(Base):
    """Vergrendelde voorspelling. Na insert onwijzigbaar."""
    __tablename__ = "predictions"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    fixture_id: Mapped[str] = mapped_column(ForeignKey("fixtures.id"))
    model_id: Mapped[str] = mapped_column(ForeignKey("model_registry.id"))
    horizon: Mapped[str] = mapped_column(String(16))  # T-24h | T-6h | T-60m | backtest
    cutoff_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    generated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    locked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    dataset_hash: Mapped[str] = mapped_column(String(64))
    data_status: Mapped[str] = mapped_column(String(16))  # DEMO | LIVE | STALE | PARTIAL | BLOCKED | VERIFIED
    coverage: Mapped[float] = mapped_column(Float)
    missing_fields: Mapped[list] = mapped_column(JSON, default=list)
    p_home: Mapped[float] = mapped_column(Float)
    p_draw: Mapped[float] = mapped_column(Float)
    p_away: Mapped[float] = mapped_column(Float)
    lambda_home: Mapped[float | None] = mapped_column(Float, nullable=True)
    lambda_away: Mapped[float | None] = mapped_column(Float, nullable=True)
    top_home: Mapped[int | None] = mapped_column(Integer, nullable=True)
    top_away: Mapped[int | None] = mapped_column(Integer, nullable=True)
    top_p: Mapped[float | None] = mapped_column(Float, nullable=True)
    score_matrix: Mapped[list | None] = mapped_column(JSON, nullable=True)
    rest_mass: Mapped[float | None] = mapped_column(Float, nullable=True)
    explanation: Mapped[str | None] = mapped_column(Text, nullable=True)
    __table_args__ = (UniqueConstraint("fixture_id", "model_id", "horizon", name="uq_prediction_lock"),)


class PredictionEvaluation(Base):
    """Evaluatie naast de voorspelling (de voorspelling zelf verandert nooit).
    Een uitgestelde of afgelaste wedstrijd krijgt status 'void' en telt niet mee."""
    __tablename__ = "prediction_evaluations"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    prediction_id: Mapped[str] = mapped_column(ForeignKey("predictions.id"))
    result_id: Mapped[str | None] = mapped_column(ForeignKey("results.id"), nullable=True)
    status: Mapped[str] = mapped_column(String(16))  # evaluated | void
    outcome: Mapped[str | None] = mapped_column(String(1), nullable=True)  # H | D | A
    brier: Mapped[float | None] = mapped_column(Float, nullable=True)
    log_loss: Mapped[float | None] = mapped_column(Float, nullable=True)
    log_loss_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    evaluated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Audit(Base):
    __tablename__ = "audits"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    prediction_id: Mapped[str] = mapped_column(ForeignKey("predictions.id"))
    error_class: Mapped[str] = mapped_column(String(64))
    evidence: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Experiment(Base):
    __tablename__ = "experiments"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    hypothesis: Mapped[str] = mapped_column(Text)
    config: Mapped[dict] = mapped_column(JSON, default=dict)
    dataset_hash: Mapped[str] = mapped_column(String(64))
    metrics: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class OddsSnapshot(Base):
    """packages/contracts/odds-snapshot.schema.json. Uitsluitend onderzoek; nog geen bron gekoppeld."""
    __tablename__ = "odds_snapshots"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    source_id: Mapped[str] = mapped_column(ForeignKey("sources.id"))
    bookmaker_id: Mapped[str] = mapped_column(String(64))
    fixture_id: Mapped[str] = mapped_column(ForeignKey("fixtures.id"))
    market_id: Mapped[str] = mapped_column(String(32))
    selection_id: Mapped[str] = mapped_column(String(32))
    odds: Mapped[float] = mapped_column(Float)
    odds_format: Mapped[str] = mapped_column(String(16), default="decimal")
    currency: Mapped[str | None] = mapped_column(String(8), nullable=True)
    observed_at_utc: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    status: Mapped[str] = mapped_column(String(16))
    rules_version: Mapped[str] = mapped_column(String(32))
    ingest_run_id: Mapped[str | None] = mapped_column(ForeignKey("ingest_runs.id"), nullable=True)


# ---------------------------------------------------------------- assets en licenties
class Asset(Base):
    __tablename__ = "assets"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    entity_type: Mapped[str] = mapped_column(String(32))
    entity_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    kind: Mapped[str] = mapped_column(String(32))  # crest | portrait | hero | logo | fallback
    url: Mapped[str] = mapped_column(String(500))
    licence: Mapped[str] = mapped_column(Text)
    attribution: Mapped[str | None] = mapped_column(Text, nullable=True)
    checksum: Mapped[str | None] = mapped_column(String(80), nullable=True)
    cache_version: Mapped[str | None] = mapped_column(String(32), nullable=True)
    expires_at: Mapped[date | None] = mapped_column(Date, nullable=True)
    source_id: Mapped[str | None] = mapped_column(ForeignKey("sources.id"), nullable=True)


# ---------------------------------------------------------------- accounts (fase 8; nog geen logica)
class User(Base):
    __tablename__ = "users"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    email: Mapped[str] = mapped_column(String(320), unique=True)
    role: Mapped[str] = mapped_column(String(16), default="member")  # founder | admin | member
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    timezone: Mapped[str] = mapped_column(String(64), default="Europe/Amsterdam")
    mode: Mapped[str] = mapped_column(String(16), default="simple")


class AccessCode(Base):
    """SIQ-toegangscode: alleen de hash wordt bewaard; eenmalig; pas uitgegeven na bevestigde betaling."""
    __tablename__ = "access_codes"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    code_hash: Mapped[str] = mapped_column(String(128), unique=True)
    plan: Mapped[str] = mapped_column(String(16))
    issued_for_payment: Mapped[str | None] = mapped_column(String(100), nullable=True)
    redeemed_by: Mapped[str | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    redeemed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    revoked: Mapped[bool] = mapped_column(Boolean, default=False)


class AgentRun(Base):
    __tablename__ = "agent_runs"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    agent_no: Mapped[int] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(16))  # queued | running | completed | blocked | error
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    tool_version: Mapped[str | None] = mapped_column(String(64), nullable=True)
    evidence: Mapped[dict] = mapped_column(JSON, default=dict)
    cost_eur: Mapped[float | None] = mapped_column(Float, nullable=True)
    error: Mapped[str | None] = mapped_column(Text, nullable=True)


class AuditLog(Base):
    __tablename__ = "audit_logs"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    actor: Mapped[str] = mapped_column(String(100))
    action: Mapped[str] = mapped_column(String(100))
    detail: Mapped[dict] = mapped_column(JSON, default=dict)
