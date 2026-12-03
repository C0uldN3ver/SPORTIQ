# infra

Lokaal: `docker-compose.yml` in de root (PostgreSQL 16 + API). API-image: `services/Dockerfile` (migraties bij start).
Hosting: `render.yaml` (API in Frankfurt) en `apps/web/vercel.json` (security-headers voor de site). Secrets alleen in het dashboard van de host, nooit in de repo.
Nog niet ingericht: geplande dagelijkse sync (cron/worker), back-ups en monitoring. Dat volgt zodra B4–B6 zijn besloten.
