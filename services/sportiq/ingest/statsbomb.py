"""Hudl StatsBomb Open Data [S02]: https://github.com/statsbomb/open-data

Rechten: vrij voor onderzoek en 'genuine interest in football analytics'. Bij publiceren van
analyses: bron StatsBomb vermelden en hun logo gebruiken. Commercieel gebruik is NIET bevestigd,
daarom rights_status = research_only.

Tijdzone: de kick_off-tijden in deze bestanden hebben geen consistente tijdzone (gecontroleerd op
Premier League 2015/16: de ene wedstrijd staat in UTC, de andere in CET/CEST). Daarom wordt
kickoff_utc niet gevuld en staat kickoff_tz_status op 'onbekend'.
"""
from __future__ import annotations

import json
from datetime import date

from sqlalchemy.orm import Session

from .base import HttpFetcher, NormFixture, NormSeason, NormTeam, RawStore, SourceInfo

BASE = "https://raw.githubusercontent.com/statsbomb/open-data/master/data"

SOURCE = SourceInfo(
    id="statsbomb-open-data",
    name="Hudl StatsBomb Open Data",
    url="https://github.com/statsbomb/open-data",
    licence="Vrij voor onderzoeksprojecten en oprechte interesse in voetbalanalyse (README 'Terms & Conditions'). "
            "Bij publiceren of delen: bron StatsBomb vermelden en StatsBomb-logo uit hun Media Pack gebruiken.",
    rights_status="research_only",
    attribution="Data: StatsBomb (Hudl Open Data). Logo: statsbomb.com/media-pack",
    checked_at=date(2026, 12, 3),
)


class StatsBombOpenData:
    source = SOURCE

    def __init__(self, fetcher: HttpFetcher | None = None, store: RawStore | None = None):
        self.fetcher = fetcher or HttpFetcher(min_interval=0.3)
        self.store = store or RawStore()

    def _get_json(self, session: Session, run_id: str, path: str):
        url = f"{BASE}/{path}"
        content = self.fetcher.get(url)
        snap = self.store.save(session, source_id=SOURCE.id, uri=url, content=content, run_id=run_id)
        return json.loads(content), snap.id

    def season(self, competition_id: str, season_id: str, *, session: Session, run_id: str) -> NormSeason:
        comps, s1 = self._get_json(session, run_id, "competitions.json")
        meta = next((c for c in comps if str(c["competition_id"]) == str(competition_id)
                     and str(c["season_id"]) == str(season_id)), None)
        if meta is None:
            raise ValueError(f"StatsBomb kent competitie {competition_id} seizoen {season_id} niet.")
        matches, s2 = self._get_json(session, run_id, f"matches/{competition_id}/{season_id}.json")
        out = NormSeason(competition_provider_id=str(competition_id), competition_name=meta["competition_name"],
                         country=meta.get("country_name"), gender=meta.get("competition_gender"),
                         season_provider_id=str(season_id), season_name=meta["season_name"], snapshot_ids=[s1, s2])
        for m in matches:
            ht, at = m["home_team"], m["away_team"]
            finished = m.get("home_score") is not None and m.get("away_score") is not None
            out.fixtures.append(NormFixture(
                provider_id=str(m["match_id"]),
                match_date=date.fromisoformat(m["match_date"]) if m.get("match_date") else None,
                home=NormTeam(str(ht["home_team_id"]), ht["home_team_name"], (ht.get("country") or {}).get("name")),
                away=NormTeam(str(at["away_team_id"]), at["away_team_name"], (at.get("country") or {}).get("name")),
                status="finished" if finished else "scheduled",
                home_goals=m.get("home_score"), away_goals=m.get("away_score"),
                kickoff_raw=(m.get("kick_off") or None), kickoff_utc=None, kickoff_tz_status="onbekend",
                matchweek=m.get("match_week"), venue=(m.get("stadium") or {}).get("name"),
                stage=(m.get("competition_stage") or {}).get("name"),
            ))
        return out
