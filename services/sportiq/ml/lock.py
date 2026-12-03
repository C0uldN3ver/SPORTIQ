"""Prediction lock en evaluatie.

- Een voorspelling wordt één keer vastgelegd per (wedstrijd, model, horizon) en daarna nooit gewijzigd.
- Wordt dezelfde voorspelling opnieuw berekend (bijv. een herhaalde backtest), dan moet de uitkomst
  identiek zijn. Een afwijking is een reproduceerbaarheidsfout, geen reden om te overschrijven.
- Uitgestelde of afgelaste wedstrijden: evaluatie 'void', telt niet als verlies.
"""
from __future__ import annotations

from datetime import datetime

import numpy as np
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db.models import ModelVersion, Prediction, PredictionEvaluation, Result
from .metrics import OUT, outcome


class ReproducibilityError(RuntimeError):
    pass


def ensure_model(session: Session, model_id: str, family: str, params: dict) -> ModelVersion:
    mv = session.get(ModelVersion, model_id)
    if mv is None:
        mv = ModelVersion(id=model_id, family=family, params=params, code_ref="sportiq.ml")
        session.add(mv)
        session.flush()
    return mv


def lock_prediction(session: Session, *, fixture_id: str, model_id: str, horizon: str, cutoff_at: datetime,
                    dataset_hash: str, data_status: str, coverage: float, missing_fields: list[str], probs: np.ndarray,
                    lambdas: tuple[float, float] | None = None, top: tuple[int, int] | None = None,
                    top_p: float | None = None, matrix: np.ndarray | None = None, rest_mass: float | None = None,
                    explanation: str | None = None) -> tuple[Prediction, bool]:
    p = [round(float(x), 6) for x in probs]
    existing = session.scalar(select(Prediction).where(Prediction.fixture_id == fixture_id,
                                                       Prediction.model_id == model_id, Prediction.horizon == horizon))
    if existing is not None:
        same = ([existing.p_home, existing.p_draw, existing.p_away] == p and existing.dataset_hash == dataset_hash)
        if not same:
            raise ReproducibilityError(
                f"Herberekening van {model_id} voor wedstrijd {fixture_id} wijkt af van de vergrendelde voorspelling.")
        return existing, False
    pred = Prediction(fixture_id=fixture_id, model_id=model_id, horizon=horizon, cutoff_at=cutoff_at,
                      dataset_hash=dataset_hash, data_status=data_status, coverage=coverage,
                      missing_fields=missing_fields, p_home=p[0], p_draw=p[1], p_away=p[2],
                      lambda_home=round(lambdas[0], 6) if lambdas else None,
                      lambda_away=round(lambdas[1], 6) if lambdas else None,
                      top_home=top[0] if top else None, top_away=top[1] if top else None,
                      top_p=round(top_p, 6) if top_p is not None else None,
                      score_matrix=np.round(matrix, 6).tolist() if matrix is not None else None,
                      rest_mass=round(rest_mass, 8) if rest_mass is not None else None, explanation=explanation)
    session.add(pred)
    session.flush()
    return pred, True


def evaluate(session: Session, pred: Prediction, result: Result | None, *, void: bool = False) -> PredictionEvaluation:
    done = session.scalar(select(PredictionEvaluation).where(PredictionEvaluation.prediction_id == pred.id))
    if done is not None:
        return done
    if void or result is None:
        ev = PredictionEvaluation(prediction_id=pred.id, status="void")
    else:
        o = outcome(result.home_goals_90, result.away_goals_90)
        p = np.array([pred.p_home, pred.p_draw, pred.p_away])
        y = OUT[o]
        brier = float(((p - np.eye(3)[y]) ** 2).sum())
        ll = float(-np.log(max(p[y], 1e-12)))
        lls = None
        if pred.score_matrix is not None:
            m = np.array(pred.score_matrix)
            hg, ag = result.home_goals_90, result.away_goals_90
            if hg < m.shape[0] and ag < m.shape[1]:
                lls = float(-np.log(max(m[hg, ag] / m.sum(), 1e-12)))
        ev = PredictionEvaluation(prediction_id=pred.id, result_id=result.id, status="evaluated", outcome=o,
                                  brier=brier, log_loss=ll, log_loss_score=lls)
    session.add(ev)
    session.flush()
    return ev
