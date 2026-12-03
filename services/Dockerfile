# SPORTIQ API + jobs. Build vanuit de repo-root: docker build -f services/Dockerfile .
FROM python:3.12-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 SPORTIQ_DATA_DIR=/data SPORTIQ_ROOT=/app
COPY services/pyproject.toml services/
COPY services/sportiq services/sportiq
COPY services/migrations services/migrations
COPY services/alembic.ini services/
COPY packages packages
COPY docs/rapporten docs/rapporten
RUN pip install --no-cache-dir "./services[postgres]"
RUN useradd -m sportiq && mkdir -p /data && chown sportiq /data
USER sportiq
EXPOSE 8000
# Migraties bij start, daarna de read-only API.
CMD ["sh", "-c", "sportiq db-upgrade && uvicorn sportiq.api.app:app --host 0.0.0.0 --port ${PORT:-8000}"]
