"""Poisson- en Dixon-Coles-model (Dixon & Coles 1997 [S09]).

λ_thuis = exp(μ + aanval_thuis + verdediging_uit + thuisvoordeel)
λ_uit   = exp(μ + aanval_uit + verdediging_thuis)
Dixon-Coles voegt een correctie ρ toe voor 0–0, 1–0, 0–1 en 1–1 en weegt oudere wedstrijden lichter
(tijdsgewicht exp(-ξ·dagen)). Kleine L2-straf op aanval/verdediging stabiliseert vroeg in het seizoen.
"""
from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np
from scipy.optimize import minimize
from scipy.special import gammaln

MAX_GOALS = 10


@dataclass
class PoissonConfig:
    name: str
    dixon_coles: bool
    xi_per_day: float  # tijdsgewicht; 0 = alle wedstrijden even zwaar
    l2: float = 0.05

    @property
    def model_id(self) -> str:
        return f"{self.name}-1.0.0"


POISSON = PoissonConfig("poisson", dixon_coles=False, xi_per_day=0.0)
DIXON_COLES = PoissonConfig("dixon-coles", dixon_coles=True, xi_per_day=0.0019)


def _tau(hg, ag, lh, la, rho):
    t = np.ones_like(lh)
    t = np.where((hg == 0) & (ag == 0), 1 - lh * la * rho, t)
    t = np.where((hg == 0) & (ag == 1), 1 + lh * rho, t)
    t = np.where((hg == 1) & (ag == 0), 1 + la * rho, t)
    t = np.where((hg == 1) & (ag == 1), 1 - rho, t)
    return t


@dataclass
class PoissonFit:
    teams: list[str]
    mu: float
    home: float
    rho: float
    attack: np.ndarray
    defence: np.ndarray
    x: np.ndarray = field(repr=False)

    def lambdas(self, home: str, away: str) -> tuple[float, float]:
        i, j = self.teams.index(home), self.teams.index(away)
        lh = np.exp(self.mu + self.attack[i] + self.defence[j] + self.home)
        la = np.exp(self.mu + self.attack[j] + self.defence[i])
        return float(lh), float(la)

    def score_matrix(self, home: str, away: str) -> np.ndarray:
        lh, la = self.lambdas(home, away)
        g = np.arange(MAX_GOALS + 1)
        ph = np.exp(-lh + g * np.log(lh) - gammaln(g + 1))
        pa = np.exp(-la + g * np.log(la) - gammaln(g + 1))
        m = np.outer(ph, pa)
        if self.rho:
            m[0, 0] *= 1 - lh * la * self.rho
            m[0, 1] *= 1 + lh * self.rho
            m[1, 0] *= 1 + la * self.rho
            m[1, 1] *= 1 - self.rho
        return m


def fit(matches: list[tuple[str, str, int, int, float]], cfg: PoissonConfig, x0: np.ndarray | None = None) -> PoissonFit:
    """matches: (thuis, uit, doelpunten thuis, doelpunten uit, dagen geleden t.o.v. cutoff)."""
    teams = sorted({m[0] for m in matches} | {m[1] for m in matches})
    n = len(teams)
    ix = {t: i for i, t in enumerate(teams)}
    h = np.array([ix[m[0]] for m in matches])
    a = np.array([ix[m[1]] for m in matches])
    hg = np.array([m[2] for m in matches], dtype=float)
    ag = np.array([m[3] for m in matches], dtype=float)
    w = np.exp(-cfg.xi_per_day * np.array([m[4] for m in matches], dtype=float))
    const = gammaln(hg + 1) + gammaln(ag + 1)

    def unpack(x):
        att = x[:n] - x[:n].mean()  # som-nul-restrictie
        de = x[n:2 * n] - x[n:2 * n].mean()
        return att, de, x[2 * n], x[2 * n + 1], (x[2 * n + 2] if cfg.dixon_coles else 0.0)

    def nll(x):
        att, de, mu, home, rho = unpack(x)
        llh = mu + att[h] + de[a] + home
        lla = mu + att[a] + de[h]
        lh, la = np.exp(llh), np.exp(lla)
        ll = hg * llh - lh + ag * lla - la - const
        if cfg.dixon_coles:
            ll = ll + np.log(np.clip(_tau(hg, ag, lh, la, rho), 1e-10, None))
        return -(w * ll).sum() + cfg.l2 * ((att ** 2).sum() + (de ** 2).sum())

    k = 2 * n + 2 + (1 if cfg.dixon_coles else 0)
    if x0 is None or len(x0) != k:
        x0 = np.zeros(k)
        x0[2 * n] = np.log(max(hg.mean(), 0.1) * 0.5 + max(ag.mean(), 0.1) * 0.5)
        x0[2 * n + 1] = 0.2
    bounds = [(None, None)] * (2 * n + 2) + ([(-0.2, 0.2)] if cfg.dixon_coles else [])
    res = minimize(nll, x0, method="L-BFGS-B", bounds=bounds, options={"maxiter": 500})
    att, de, mu, home, rho = unpack(res.x)
    return PoissonFit(teams, float(mu), float(home), float(rho), att, de, res.x)


def summarize(m: np.ndarray) -> dict:
    total = float(m.sum())
    ph = float(np.tril(m, -1).sum())
    pd = float(np.trace(m))
    pa = float(np.triu(m, 1).sum())
    s = ph + pd + pa
    i, j = np.unravel_index(np.argmax(m), m.shape)
    return {"p": np.array([ph, pd, pa]) / s, "top": (int(i), int(j)), "top_p": float(m[i, j] / s),
            "rest_mass": max(0.0, 1.0 - total)}
