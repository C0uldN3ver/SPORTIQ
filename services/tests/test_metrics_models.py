import numpy as np
import pytest

from sportiq.ml.elo import Elo
from sportiq.ml.metrics import brier, calibration, log_loss, paired_bootstrap, rps, wilson
from sportiq.ml.poisson import DIXON_COLES, POISSON, PoissonFit, fit, summarize


def test_brier_conventie():
    y = np.array([0, 1, 2])
    assert brier(np.eye(3), y).mean() == 0
    assert brier(np.full((3, 3), 1 / 3), y).mean() == pytest.approx(2 / 3)


def test_log_loss_en_rps():
    p = np.array([[0.5, 0.3, 0.2]])
    assert log_loss(p, np.array([0]))[0] == pytest.approx(-np.log(0.5))
    assert rps(np.array([[1.0, 0, 0]]), np.array([2]))[0] == pytest.approx(1.0)
    assert rps(np.array([[0, 0, 1.0]]), np.array([2]))[0] == pytest.approx(0.0)


def test_wilson_en_kalibratie():
    lo, hi = wilson(50, 100)
    assert lo < 0.5 < hi
    rows, ece = calibration(np.array([[0.6, 0.3, 0.1]] * 10), np.array([0] * 6 + [1] * 3 + [2]))
    assert sum(r["n"] for r in rows) == 30 and ece == pytest.approx(0.0, abs=1e-9)


def test_bootstrap_deterministisch():
    a, b = np.array([1.0, 2, 3, 4]), np.array([1.0, 1, 1, 1])
    assert paired_bootstrap(a, b) == paired_bootstrap(a, b)


def _fit_from_lambdas(lh, la, rho=0.0):
    return PoissonFit(["A", "B"], mu=np.log(la), home=np.log(lh / la), rho=rho, attack=np.zeros(2), defence=np.zeros(2), x=np.zeros(1))


def test_scorelab_blueprint_p26():
    """Blueprint p.26: λ 1,6 / 1,1 → 1–1 ≈ 11,8%."""
    m = _fit_from_lambdas(1.6, 1.1).score_matrix("A", "B")
    assert m[1, 1] == pytest.approx(0.1183, abs=5e-4)
    s = summarize(m)
    assert s["p"].sum() == pytest.approx(1.0)
    assert 0 <= s["rest_mass"] < 1e-4  # restmassa buiten 0–10 doelpunten
    assert s["top"] == (1, 1)


def test_dixon_coles_correctie_verandert_lage_scores():
    base = _fit_from_lambdas(1.4, 1.0).score_matrix("A", "B")
    dc = _fit_from_lambdas(1.4, 1.0, rho=-0.1).score_matrix("A", "B")
    assert dc[0, 0] > base[0, 0] and dc[1, 1] > base[1, 1] and dc[2, 2] == base[2, 2]


def test_fit_herkent_sterkere_ploeg():
    ms = []
    for k in range(30):
        ms += [("Sterk", "Zwak", 3, 0, k), ("Zwak", "Sterk", 0, 2, k), ("Sterk", "Mid", 2, 1, k), ("Mid", "Zwak", 1, 0, k)]
    for cfg in (POISSON, DIXON_COLES):
        f = fit(ms, cfg)
        lh, la = f.lambdas("Sterk", "Zwak")
        assert lh > la


def test_elo_update_en_kansen():
    e = Elo()
    e.update("A", "B", 3, 0)
    assert e.rating("A") > 1500 > e.rating("B")
    p = e.probs("A", "B", 0.27)
    assert p.sum() == pytest.approx(1.0) and p[0] > p[2]
