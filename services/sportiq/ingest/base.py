from __future__ import annotations

import hashlib
import time
from dataclasses import dataclass, field
from datetime import date, datetime
from pathlib import Path
from typing import Protocol

import httpx
from sqlalchemy.orm import Session

from ..config import RAW_DIR
from ..db.models import RawSnapshot


@dataclass(frozen=True)
class SourceInfo:
    id: str
    name: str
    url: str
    licence: str
    rights_status: str  # research_only | commercial_confirmed | unknown | blocked
    attribution: str | None = None
    checked_at: date | None = None


@dataclass
class NormTeam:
    provider_id: str
    name: str
    country: str | None = None


@dataclass
class NormFixture:
    provider_id: str
    match_date: date | None
    home: NormTeam
    away: NormTeam
    status: str  # scheduled | finished | postponed | cancelled
    home_goals: int | None = None
    away_goals: int | None = None
    kickoff_raw: str | None = None
    kickoff_utc: datetime | None = None
    kickoff_tz_status: str = "onbekend"
    matchweek: int | None = None
    venue: str | None = None
    stage: str | None = None


@dataclass
class NormSeason:
    competition_provider_id: str
    competition_name: str
    country: str | None
    gender: str | None
    season_provider_id: str
    season_name: str
    fixtures: list[NormFixture] = field(default_factory=list)
    snapshot_ids: list[str] = field(default_factory=list)


class Provider(Protocol):
    source: SourceInfo

    def season(self, competition_id: str, season_id: str, *, session: Session, run_id: str) -> NormSeason: ...


class HttpFetcher:
    """HTTP met timeout, retries met exponentiële backoff en een minimale pauze tussen verzoeken."""

    def __init__(self, *, min_interval: float = 0.5, retries: int = 4, timeout: float = 30.0,
                 headers: dict[str, str] | None = None):
        self.min_interval, self.retries = min_interval, retries
        self.client = httpx.Client(timeout=timeout, headers={"User-Agent": "sportiq-ingest/0.5", **(headers or {})},
                                   follow_redirects=True)
        self._last = 0.0

    def get(self, url: str) -> bytes:
        delay = 1.0
        for attempt in range(self.retries + 1):
            wait = self.min_interval - (time.monotonic() - self._last)
            if wait > 0:
                time.sleep(wait)
            self._last = time.monotonic()
            try:
                r = self.client.get(url)
                if r.status_code == 429 or r.status_code >= 500:
                    raise httpx.HTTPStatusError(f"HTTP {r.status_code}", request=r.request, response=r)
                r.raise_for_status()
                return r.content
            except (httpx.TransportError, httpx.HTTPStatusError) as e:
                status = getattr(getattr(e, "response", None), "status_code", None)
                if attempt == self.retries or (status is not None and 400 <= status < 500 and status != 429):
                    raise
                time.sleep(delay)
                delay *= 2
        raise RuntimeError("onbereikbaar")  # pragma: no cover


class RawStore:
    """Content-addressed opslag van ruwe responses. Zelfde inhoud = zelfde bestand (dedupe)."""

    def __init__(self, root: Path = RAW_DIR):
        self.root = root

    def save(self, session: Session, *, source_id: str, uri: str, content: bytes, run_id: str | None) -> RawSnapshot:
        sha = hashlib.sha256(content).hexdigest()
        path = self.root / source_id / sha[:2] / f"{sha}.json"
        if not path.exists():
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content)
        snap = RawSnapshot(source_id=source_id, uri=uri, sha256=sha, n_bytes=len(content),
                           path=str(path.relative_to(self.root.parent) if self.root.parent in path.parents else path),
                           ingest_run_id=run_id)
        session.add(snap)
        session.flush()
        return snap
