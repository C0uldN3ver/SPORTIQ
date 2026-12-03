"""Commandoregel: `sportiq <commando>`. Zie docs/SETUP.md."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from alembic import command
from alembic.config import Config

from .config import REPO_ROOT, database_url

STATSBOMB_2015_16 = [("2", "27"), ("11", "27"), ("12", "27"), ("7", "27"), ("9", "27")]


def _alembic() -> Config:
    cfg = Config(str(REPO_ROOT / "services" / "alembic.ini"))
    cfg.set_main_option("script_location", str(REPO_ROOT / "services" / "migrations"))
    return cfg


def cmd_db_upgrade(_):
    command.upgrade(_alembic(), "head")
    print("Database bijgewerkt:", database_url().split("@")[-1])


def cmd_ingest(args):
    from .db.session import session_scope
    from .ingest.fake import FakeProvider
    from .ingest.pipeline import ingest_season
    from .ingest.statsbomb import StatsBombOpenData

    pairs = STATSBOMB_2015_16 if args.preset == "statsbomb-2015-16" else [(args.competition, args.season)]
    provider = FakeProvider() if args.provider == "fake" else StatsBombOpenData()
    for comp, season in pairs:
        with session_scope() as s:
            run = ingest_season(s, provider, comp, season)
            c = run.counts
            print(f"{provider.source.id} {comp}/{season}: {c.get('accepted')} geaccepteerd, {c.get('rejected')} geweigerd, "
                  f"{c.get('critical_issues')} kritiek, dekking {c['coverage'].get('fixture_coverage')}, "
                  f"nieuw {c.get('fixtures_created', 0)}, ongewijzigd {c.get('fixtures_unchanged', 0)}")


def cmd_backtest(args):
    from .db.session import session_scope
    from .ml.report import run_and_report

    with session_scope() as s:
        out = run_and_report(s, min_matches=args.min_matches, out_dir=Path(args.out))
    print(json.dumps(out["summary"], indent=2, ensure_ascii=False))


def cmd_coverage(args):
    from .db.session import session_scope
    from .ml.report import coverage_report

    with session_scope() as s:
        path = coverage_report(s, Path(args.out))
    print("Geschreven:", path)


def cmd_serve(args):
    import uvicorn
    uvicorn.run("sportiq.api.app:app", host=args.host, port=args.port)


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(prog="sportiq")
    sub = p.add_subparsers(required=True)
    sub.add_parser("db-upgrade", help="migraties toepassen").set_defaults(fn=cmd_db_upgrade)
    i = sub.add_parser("ingest", help="seizoen ophalen via een provider")
    i.add_argument("--provider", choices=["statsbomb", "fake"], default="statsbomb")
    i.add_argument("--preset", choices=["statsbomb-2015-16"], default=None)
    i.add_argument("--competition", default="2")
    i.add_argument("--season", default="27")
    i.set_defaults(fn=cmd_ingest)
    b = sub.add_parser("backtest", help="walk-forward backtest + evaluatierapport")
    b.add_argument("--min-matches", type=int, default=5)
    b.add_argument("--out", default=str(REPO_ROOT / "docs" / "rapporten"))
    b.set_defaults(fn=cmd_backtest)
    c = sub.add_parser("coverage", help="datadekkingsrapport")
    c.add_argument("--out", default=str(REPO_ROOT / "docs" / "data"))
    c.set_defaults(fn=cmd_coverage)
    sv = sub.add_parser("serve", help="API starten")
    sv.add_argument("--host", default="127.0.0.1")
    sv.add_argument("--port", type=int, default=8000)
    sv.set_defaults(fn=cmd_serve)
    args = p.parse_args(argv)
    args.fn(args)
    return 0


if __name__ == "__main__":
    sys.exit(main())
