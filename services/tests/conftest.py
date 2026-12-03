import os

import pytest


@pytest.fixture()
def db_url(tmp_path, monkeypatch):
    url = f"sqlite:///{tmp_path / 'test.db'}"
    monkeypatch.setenv("DATABASE_URL", url)
    monkeypatch.setenv("SPORTIQ_DATA_DIR", str(tmp_path / "data"))
    from sportiq.db.models import Base
    from sportiq.db.session import get_engine
    Base.metadata.create_all(get_engine(url))
    return url


@pytest.fixture()
def session(db_url):
    from sportiq.db.session import session_factory
    s = session_factory(db_url)()
    yield s
    s.close()


@pytest.fixture()
def loaded(session, tmp_path):
    """Nep-competitie ingeladen, inclusief bewuste fouten."""
    from sportiq.ingest.base import RawStore
    from sportiq.ingest.fake import FakeProvider
    from sportiq.ingest.pipeline import ingest_season
    run = ingest_season(session, FakeProvider(store=RawStore(tmp_path / "raw")), "C1", "S1")
    session.commit()
    return run
