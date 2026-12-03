"""Prediction lock: een vergrendelde voorspelling mag na insert niet worden gewijzigd of verwijderd.
Applicatielaag-bewaking (alle databases); in Postgres zet de migratie daarnaast een trigger."""
from __future__ import annotations

from sqlalchemy import event
from sqlalchemy.orm import Session

from .models import Prediction


class LockedPredictionError(RuntimeError):
    pass


@event.listens_for(Session, "before_flush")
def _guard_predictions(session: Session, flush_context, instances):  # noqa: ANN001
    for obj in session.dirty:
        if isinstance(obj, Prediction) and session.is_modified(obj, include_collections=False):
            raise LockedPredictionError(f"Voorspelling {obj.id} is vergrendeld en kan niet worden gewijzigd.")
    for obj in session.deleted:
        if isinstance(obj, Prediction):
            raise LockedPredictionError(f"Voorspelling {obj.id} is vergrendeld en kan niet worden verwijderd.")
