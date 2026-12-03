"""Configuratie uit omgevingsvariabelen. Geen geheimen in code; zie .env.example in de root."""
from __future__ import annotations

import os
from pathlib import Path

REPO_ROOT = Path(os.environ.get("SPORTIQ_ROOT", Path(__file__).resolve().parents[2]))
DATA_DIR = Path(os.environ.get("SPORTIQ_DATA_DIR", REPO_ROOT / "data"))
RAW_DIR = DATA_DIR / "raw"


def database_url() -> str:
    url = os.environ.get("DATABASE_URL")
    if url:
        # Managed hosts geven vaak postgres:// of postgresql://; SQLAlchemy + psycopg3 wil postgresql+psycopg://
        if url.startswith("postgres://"):
            url = "postgresql://" + url[len("postgres://"):]
        if url.startswith("postgresql://"):
            url = "postgresql+psycopg://" + url[len("postgresql://"):]
        return url
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    return f"sqlite:///{DATA_DIR / 'sportiq.db'}"


def cors_origins() -> list[str]:
    raw = os.environ.get("SPORTIQ_CORS_ORIGINS", "http://localhost:5173")
    return [o.strip() for o in raw.split(",") if o.strip()]
