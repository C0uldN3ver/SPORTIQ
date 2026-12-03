"""Nep-provider voor lokale ontwikkeling en tests (blueprint p.36: 'fake providerfixtures').
Bevat bewust fouten zodat de kwaliteitsgate getest wordt. Wordt nooit als echte data getoond."""
from __future__ import annotations

import json
from datetime import date, timedelta

from sqlalchemy.orm import Session

from .base import NormFixture, NormSeason, NormTeam, RawStore, SourceInfo

SOURCE = SourceInfo(id="fake-provider", name="Nep-provider (tests)", url="local://fake",
                    licence="Synthetische testdata", rights_status="research_only", attribution=None)

TEAMS = [NormTeam(f"T{i}", f"Testclub {chr(65 + i)}") for i in range(6)]


def schedule(seed: int = 7, with_errors: bool = True) -> list[NormFixture]:
    """Dubbele competitie met 6 teams (30 wedstrijden), deterministische uitslagen."""
    s = seed
    out: list[NormFixture] = []
    start = date(2025, 8, 9)
    n = len(TEAMS)
    rounds = []
    idx = list(range(n))
    for r in range(n - 1):
        pairs = [(idx[i], idx[n - 1 - i]) for i in range(n // 2)]
        rounds.append(pairs)
        idx = [idx[0]] + [idx[-1]] + idx[1:-1]
    rounds += [[(b, a) for a, b in rnd] for rnd in rounds]
    for w, rnd in enumerate(rounds, start=1):
        for h, a in rnd:
            s = s * 16807 % 2147483647
            hg, ag = s % 4, (s // 7) % 3
            out.append(NormFixture(provider_id=f"F{w:02d}{h}{a}", match_date=start + timedelta(days=7 * (w - 1)),
                                   home=TEAMS[h], away=TEAMS[a], status="finished", home_goals=hg, away_goals=ag,
                                   kickoff_raw="20:00", matchweek=w))
    if with_errors:
        out[3].status, out[3].home_goals, out[3].away_goals = "postponed", None, None
        out.append(NormFixture(provider_id=out[0].provider_id, match_date=out[0].match_date, home=out[0].home,
                               away=out[0].away, status="finished", home_goals=1, away_goals=1, matchweek=1))  # dubbel
        out.append(NormFixture(provider_id="BAD1", match_date=date(2025, 9, 1), home=TEAMS[0], away=TEAMS[0],
                               status="finished", home_goals=1, away_goals=0))  # thuis == uit
        out.append(NormFixture(provider_id="BAD2", match_date=date(2025, 9, 2), home=TEAMS[1], away=TEAMS[2],
                               status="finished", home_goals=-1, away_goals=0))  # negatief
    return out


class FakeProvider:
    source = SOURCE

    def __init__(self, store: RawStore | None = None, with_errors: bool = True):
        self.store, self.with_errors = store or RawStore(), with_errors

    def season(self, competition_id: str, season_id: str, *, session: Session, run_id: str) -> NormSeason:
        fx = schedule(with_errors=self.with_errors)
        raw = json.dumps([f.provider_id for f in fx]).encode()
        snap = self.store.save(session, source_id=SOURCE.id, uri="local://fake/season", content=raw, run_id=run_id)
        return NormSeason(competition_provider_id=competition_id, competition_name="Testcompetitie", country="NL",
                          gender="male", season_provider_id=season_id, season_name="2025/2026",
                          fixtures=fx, snapshot_ids=[snap.id])
