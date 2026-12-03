"""Elo-model. Iedereen start op 1500 (koude start, geen vorig seizoen beschikbaar).
1X2: verwachte score E uit Elo; P(gelijk) = gelijkspelfrequentie in de competitie tot de cutoff
(Laplace-afgevlakt); P(thuis) = E - P(gelijk)/2."""
from __future__ import annotations

import math
from dataclasses import dataclass, field

import numpy as np


@dataclass
class EloConfig:
    k: float = 20.0
    home_adv: float = 60.0
    start: float = 1500.0
    model_id: str = "elo-1.0.0"


@dataclass
class Elo:
    cfg: EloConfig = field(default_factory=EloConfig)
    r: dict[str, float] = field(default_factory=dict)

    def rating(self, t: str) -> float:
        return self.r.get(t, self.cfg.start)

    def expected(self, home: str, away: str) -> float:
        d = self.rating(home) + self.cfg.home_adv - self.rating(away)
        return 1 / (1 + 10 ** (-d / 400))

    def probs(self, home: str, away: str, draw_rate: float) -> np.ndarray:
        e = self.expected(home, away)
        ph = min(max(e - draw_rate / 2, 0.01), 0.98)
        pa = max(1 - ph - draw_rate, 0.01)
        p = np.array([ph, draw_rate, pa])
        return p / p.sum()

    def update(self, home: str, away: str, hg: int, ag: int) -> None:
        e = self.expected(home, away)
        s = 1.0 if hg > ag else 0.0 if hg < ag else 0.5
        mult = math.log(abs(hg - ag) + 1) + 1 if hg != ag else 1.0
        delta = self.cfg.k * mult * (s - e)
        self.r[home] = self.rating(home) + delta
        self.r[away] = self.rating(away) - delta
