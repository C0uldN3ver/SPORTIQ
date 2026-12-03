"""Evaluatiemaatstaven (blueprint p.28).

Brier-conventie: gemiddelde over wedstrijden van de som over de drie 1X2-categorieën van (p - y)^2
(bereik 0–2, lager is beter). Log loss: -ln(kans op de werkelijke uitkomst), natuurlijke logaritme.
RPS: ranked probability score voor de geordende uitkomsten thuis < gelijk < uit (bereik 0–1).
"""
from __future__ import annotations

import math

import numpy as np

OUT = {"H": 0, "D": 1, "A": 2}
EPS = 1e-12


def outcome(hg: int, ag: int) -> str:
    return "H" if hg > ag else "A" if ag > hg else "D"


def brier(p: np.ndarray, y: np.ndarray) -> np.ndarray:
    onehot = np.eye(3)[y]
    return ((p - onehot) ** 2).sum(axis=1)


def log_loss(p: np.ndarray, y: np.ndarray) -> np.ndarray:
    return -np.log(np.clip(p[np.arange(len(y)), y], EPS, 1.0))


def rps(p: np.ndarray, y: np.ndarray) -> np.ndarray:
    onehot = np.eye(3)[y]
    cp, co = np.cumsum(p, axis=1)[:, :2], np.cumsum(onehot, axis=1)[:, :2]
    return ((cp - co) ** 2).sum(axis=1) / 2


def wilson(k: int, n: int, z: float = 1.96) -> tuple[float, float]:
    if n == 0:
        return (math.nan, math.nan)
    ph = k / n
    d = 1 + z * z / n
    c = (ph + z * z / (2 * n)) / d
    h = z * math.sqrt(ph * (1 - ph) / n + z * z / (4 * n * n)) / d
    return (max(0.0, c - h), min(1.0, c + h))


def calibration(p: np.ndarray, y: np.ndarray, bins: int = 10) -> tuple[list[dict], float]:
    """Alle drie de uitkomstkansen gepoold. Geeft per bin aantal, gemiddelde kans, waargenomen
    frequentie en 95%-Wilson-interval; plus de expected calibration error (ECE)."""
    probs = p.reshape(-1)
    hits = np.eye(3)[y].reshape(-1)
    edges = np.linspace(0, 1, bins + 1)
    rows, ece, n = [], 0.0, len(probs)
    for i in range(bins):
        m = (probs >= edges[i]) & ((probs < edges[i + 1]) if i < bins - 1 else (probs <= edges[i + 1]))
        k = int(m.sum())
        if k == 0:
            continue
        mp, obs = float(probs[m].mean()), float(hits[m].mean())
        lo, hi = wilson(int(hits[m].sum()), k)
        rows.append({"bin": f"{edges[i]:.1f}–{edges[i + 1]:.1f}", "n": k, "gem_kans": mp, "waargenomen": obs,
                     "ci_laag": lo, "ci_hoog": hi})
        ece += k / n * abs(mp - obs)
    return rows, ece


def paired_bootstrap(a: np.ndarray, b: np.ndarray, n: int = 2000, seed: int = 20151516) -> tuple[float, float, float]:
    """Gemiddeld verschil a - b met 95%-bootstrapinterval (gepaard, deterministische seed)."""
    rng = np.random.default_rng(seed)
    d = a - b
    idx = rng.integers(0, len(d), size=(n, len(d)))
    means = d[idx].mean(axis=1)
    return float(d.mean()), float(np.percentile(means, 2.5)), float(np.percentile(means, 97.5))
