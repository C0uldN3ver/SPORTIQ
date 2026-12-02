# services/api — NOG NIET GEBOUWD

Gepland (blueprint p.14/p.35): Python FastAPI + Pydantic, OpenAPI, PostgreSQL via Alembic.
Taken: serveert `/v1/fixtures`, `/v1/fixtures/{id}/analysis`, predictions, audits en sources; doet authenticatie, server-side RBAC (founder / member / admin) en billing-adapters.

Wordt gebouwd in fase 2 (read-only data-API) en fase 7 (leden en betalingen); zie `docs/VOORBEREIDINGSPLAN.md`.
Er draait hier niets, en de frontend toont deze service daarom als "niet gekoppeld".
