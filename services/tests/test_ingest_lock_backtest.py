import pytest
from sqlalchemy import func, select

from sportiq.db.immutability import LockedPredictionError
from sportiq.db.models import Fixture, Prediction, PredictionEvaluation, QualityIssue, Result
from sportiq.ingest.base import RawStore
from sportiq.ingest.fake import FakeProvider
from sportiq.ingest.pipeline import ingest_season
from sportiq.ml.backtest import MODELS, run_season
from sportiq.ml.lock import ReproducibilityError, lock_prediction


def test_gate_houdt_fouten_tegen(session, loaded):
    codes = {q.code for q in session.scalars(select(QualityIssue))}
    assert {"DUPLICATE_FIXTURE", "HOME_EQUALS_AWAY", "NEGATIVE_GOALS"} <= codes
    assert loaded.counts["rejected"] == 3 and loaded.counts["accepted"] == 30
    assert session.scalar(select(func.count()).select_from(Fixture)) == 30
    assert session.scalar(select(func.count()).select_from(Fixture).where(Fixture.status == "postponed")) == 1


def test_ingest_is_idempotent(session, loaded, tmp_path):
    run2 = ingest_season(session, FakeProvider(store=RawStore(tmp_path / "raw")), "C1", "S1")
    assert run2.counts.get("fixtures_created", 0) == 0 and run2.counts["fixtures_unchanged"] == 30
    assert session.scalar(select(func.count()).select_from(Result)) == 29


def test_backtest_gate_void_en_reproduceerbaar(session, loaded):
    sid = loaded.counts["season_id"]
    r1 = run_season(session, sid, min_matches=3)
    session.commit()
    assert r1.n_void == 1 and r1.n_insufficient > 0 and len(r1.rows) > 0
    assert len(r1.rows) + r1.n_void + r1.n_insufficient == r1.n_fixtures
    n = session.scalar(select(func.count()).select_from(Prediction))
    assert n == len(r1.rows) * len(MODELS)
    r2 = run_season(session, sid, min_matches=3)  # herhaling: zelfde hash, geen nieuwe records
    assert r2.dataset_hash == r1.dataset_hash
    assert session.scalar(select(func.count()).select_from(Prediction)) == n
    assert session.scalar(select(func.count()).select_from(PredictionEvaluation)) == n


def test_vergrendelde_voorspelling_onwijzigbaar(session, loaded):
    run_season(session, loaded.counts["season_id"], min_matches=3)
    session.commit()
    p = session.scalars(select(Prediction)).first()
    p.p_home = 0.99
    with pytest.raises(LockedPredictionError):
        session.flush()
    session.rollback()
    session.delete(session.scalars(select(Prediction)).first())
    with pytest.raises(LockedPredictionError):
        session.flush()
    session.rollback()


def test_afwijkende_herberekening_is_fout(session, loaded):
    import numpy as np
    run_season(session, loaded.counts["season_id"], min_matches=3)
    p = session.scalars(select(Prediction)).first()
    with pytest.raises(ReproducibilityError):
        lock_prediction(session, fixture_id=p.fixture_id, model_id=p.model_id, horizon=p.horizon, cutoff_at=p.cutoff_at,
                        dataset_hash=p.dataset_hash, data_status="PARTIAL", coverage=0.3, missing_fields=[],
                        probs=np.array([0.1, 0.2, 0.7]))
