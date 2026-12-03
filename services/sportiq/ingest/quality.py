"""Data-quality gate (blueprint p.17). Kritieke fouten houden een record tegen; waarschuwingen worden
vastgelegd. Ontbrekende data wordt nooit aangevuld of verzonnen."""
from __future__ import annotations

from collections import Counter
from dataclasses import dataclass, field

from .base import NormFixture, NormSeason

MAX_PLAUSIBLE_GOALS = 12
VALID_STATUS = {"scheduled", "finished", "postponed", "cancelled"}


@dataclass
class Issue:
    severity: str  # critical | warn | info
    code: str
    message: str
    entity: str | None = None


@dataclass
class GateResult:
    accepted: list[NormFixture] = field(default_factory=list)
    rejected: list[NormFixture] = field(default_factory=list)
    issues: list[Issue] = field(default_factory=list)
    coverage: dict = field(default_factory=dict)

    @property
    def critical(self) -> int:
        return sum(i.severity == "critical" for i in self.issues)


def expected_league_fixtures(fixtures: list[NormFixture]) -> int | None:
    teams = {f.home.provider_id for f in fixtures} | {f.away.provider_id for f in fixtures}
    if len(teams) < 4:
        return None
    return len(teams) * (len(teams) - 1)  # dubbele competitie


def run_gate(season: NormSeason) -> GateResult:
    g = GateResult()
    seen: set[str] = set()
    for f in season.fixtures:
        problems: list[Issue] = []
        if f.provider_id in seen:
            problems.append(Issue("critical", "DUPLICATE_FIXTURE", "Dubbel fixture-ID; eerste record behouden.", f.provider_id))
        if f.match_date is None:
            problems.append(Issue("critical", "MISSING_DATE", "Geen wedstrijddatum.", f.provider_id))
        if f.home.provider_id == f.away.provider_id:
            problems.append(Issue("critical", "HOME_EQUALS_AWAY", "Thuis- en uitploeg zijn gelijk.", f.provider_id))
        if f.status not in VALID_STATUS:
            problems.append(Issue("critical", "INVALID_STATUS", f"Onbekende status '{f.status}'.", f.provider_id))
        for side, v in (("thuis", f.home_goals), ("uit", f.away_goals)):
            if v is not None and v < 0:
                problems.append(Issue("critical", "NEGATIVE_GOALS", f"Negatief aantal doelpunten ({side}).", f.provider_id))
            elif v is not None and v > MAX_PLAUSIBLE_GOALS:
                problems.append(Issue("warn", "IMPLAUSIBLE_GOALS", f"Ongebruikelijk hoog aantal doelpunten ({side}: {v}).", f.provider_id))
        if f.status == "finished" and (f.home_goals is None or f.away_goals is None):
            problems.append(Issue("critical", "FINISHED_WITHOUT_SCORE", "Gespeeld maar zonder uitslag.", f.provider_id))
        g.issues.extend(problems)
        if any(p.severity == "critical" for p in problems):
            g.rejected.append(f)
        else:
            g.accepted.append(f)
            seen.add(f.provider_id)

    tz_unknown = sum(f.kickoff_tz_status != "bevestigd" for f in g.accepted)
    if tz_unknown:
        g.issues.append(Issue("warn", "KICKOFF_TZ_UNKNOWN",
                              f"{tz_unknown} wedstrijden zonder betrouwbare tijdzone voor de aftrap; alleen de datum wordt gebruikt."))
    league = [f for f in g.accepted if (f.stage or "Regular Season") == "Regular Season"]
    exp = expected_league_fixtures(league)
    finished = sum(f.status == "finished" for f in g.accepted)
    statuses = Counter(f.status for f in g.accepted)
    g.coverage = {"expected_fixtures": exp, "accepted": len(g.accepted), "rejected": len(g.rejected),
                  "finished": finished, "statuses": dict(statuses),
                  "fixture_coverage": round(len(league) / exp, 4) if exp else None,
                  "fields": {"uitslag_90min": True, "datum": True, "aftraptijd_utc": False,
                             "line_ups": False, "xg": False, "blessures": False, "odds": False}}
    if exp and len(league) < exp:
        g.issues.append(Issue("warn", "INCOMPLETE_SEASON",
                              f"{len(league)} van {exp} verwachte competitiewedstrijden aanwezig ({len(league) / exp:.1%})."))
    if exp and len(league) < 0.5 * exp:
        g.issues.append(Issue("critical", "INSUFFICIENT_COVERAGE",
                              "Minder dan de helft van het seizoen aanwezig: niet geschikt voor een competitiebrede backtest."))
    return g
