import json

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from sportiq.config import REPO_ROOT
from sportiq.db.models import Fixture, Prediction
from sportiq.ml.backtest import run_season

jsonschema = pytest.importorskip("jsonschema")
SCHEMA = json.loads((REPO_ROOT / "packages" / "contracts" / "fixture-analysis.schema.json").read_text())


@pytest.fixture()
def client(session, loaded):
    run_season(session, loaded.counts["season_id"], min_matches=3)
    session.commit()
    from sportiq.api.app import app
    return TestClient(app)


def test_health_en_bronnen(client):
    assert client.get("/health").json()["status"] == "ok"
    src = client.get("/v1/sources").json()
    assert src[0]["rights_status"] == "research_only"


def test_analyse_volgt_contract(client, session):
    p = session.scalars(select(Prediction).where(Prediction.model_id == "elo-1.0.0")).first()
    body = client.get(f"/v1/fixtures/{p.fixture_id}/analysis").json()
    jsonschema.validate(body, SCHEMA)
    assert body["locked"] is True and body["error_code"] is None and body["data_status"] == "PARTIAL"
    assert abs(sum(body["probabilities_1x2"]) - 1) < 1e-5
    assert body["kickoff_utc"] is None  # tijdzone onbekend: niet gokken


def test_onvoldoende_data_en_uitgesteld(client, session):
    predicted = {p.fixture_id for p in session.scalars(select(Prediction))}
    early = session.scalars(select(Fixture).where(Fixture.status == "finished").order_by(Fixture.match_date)).first()
    assert early.id not in predicted
    b = client.get(f"/v1/fixtures/{early.id}/analysis").json()
    jsonschema.validate(b, SCHEMA)
    assert b["error_code"] == "INSUFFICIENT_DATA" and b["probabilities_1x2"] is None and b["locked"] is False
    post = session.scalars(select(Fixture).where(Fixture.status == "postponed")).first()
    b2 = client.get(f"/v1/fixtures/{post.id}/analysis").json()
    jsonschema.validate(b2, SCHEMA)
    assert b2["error_code"] == "FIXTURE_POSTPONED"


def test_fixtures_lijst_en_404(client):
    fx = client.get("/v1/fixtures", params={"limit": 5}).json()
    assert len(fx) == 5 and fx[0]["home"]["name"].startswith("Testclub")
    assert client.get("/v1/fixtures/bestaat-niet").status_code == 404
