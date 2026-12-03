"""Draait alleen met SPORTIQ_TEST_PG_URL (CI start een Postgres-service). Test de lock-trigger op databaseniveau."""
import os

import pytest
from sqlalchemy import create_engine, text

PG = os.environ.get("SPORTIQ_TEST_PG_URL")
pytestmark = pytest.mark.skipif(not PG, reason="geen Postgres beschikbaar (SPORTIQ_TEST_PG_URL)")


def test_migratie_en_lock_trigger(monkeypatch, tmp_path):
    monkeypatch.setenv("DATABASE_URL", PG)
    monkeypatch.setenv("SPORTIQ_DATA_DIR", str(tmp_path))
    from alembic import command
    from sportiq.cli import _alembic
    from sportiq.config import database_url
    command.downgrade(_alembic(), "base")
    command.upgrade(_alembic(), "head")
    eng = create_engine(database_url())
    with eng.begin() as c:
        c.execute(text("insert into sources(id,name,url,licence,rights_status) values('t','t','t','t','research_only')"))
        c.execute(text("insert into competitions(id,name) values('c','C')"))
        c.execute(text("insert into seasons(id,competition_id,name) values('s','c','2025')"))
        c.execute(text("insert into teams(id,name) values('a','A'),('b','B')"))
        c.execute(text("insert into fixtures(id,season_id,home_team_id,away_team_id,match_date,kickoff_tz_status,status,source_id,ingested_at)"
                       " values('f','s','a','b','2025-08-01','onbekend','scheduled','t',now())"))
        c.execute(text("insert into model_registry(id,family,params,status,created_at) values('m','elo','{}','challenger',now())"))
        c.execute(text("insert into predictions(id,fixture_id,model_id,horizon,cutoff_at,generated_at,locked_at,dataset_hash,"
                       "data_status,coverage,missing_fields,p_home,p_draw,p_away) values('p','f','m','T-24h',now(),now(),now(),"
                       "'h','PARTIAL',0.3,'[]',0.5,0.25,0.25)"))
    for sql in ("update predictions set p_home=0.9 where id='p'", "delete from predictions where id='p'"):
        with pytest.raises(Exception, match="vergrendeld"):
            with eng.begin() as c:
                c.execute(text(sql))
    command.downgrade(_alembic(), "base")
