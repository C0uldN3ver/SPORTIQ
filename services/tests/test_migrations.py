from sqlalchemy import create_engine, inspect


def test_alembic_upgrade_en_downgrade(tmp_path, monkeypatch):
    url = f"sqlite:///{tmp_path / 'mig.db'}"
    monkeypatch.setenv("DATABASE_URL", url)
    from sportiq.cli import _alembic
    from alembic import command
    from sportiq.db.models import Base
    command.upgrade(_alembic(), "head")
    tables = set(inspect(create_engine(url)).get_table_names())
    assert set(Base.metadata.tables) <= tables
    command.downgrade(_alembic(), "base")
    assert set(inspect(create_engine(url)).get_table_names()) <= {"alembic_version"}
