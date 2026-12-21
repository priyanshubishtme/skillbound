FROM node:24-bookworm-slim AS site
WORKDIR /site
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
ENV NEXT_TELEMETRY_DISABLED=1 STATIC_SITE=1 STUDIO_DIST=.release
RUN npm run build

FROM python:3.12-slim-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates \
    && rm -rf /var/lib/apt/lists/* && useradd --create-home --uid 10001 studio
WORKDIR /srv
COPY backend/requirements.txt backend/scanner.txt ./
RUN python -m pip install --no-cache-dir -r requirements.txt -r scanner.txt && python -m pip check
COPY backend/ ./backend/
COPY scripts/refresh_directory.py ./scripts/refresh_directory.py
COPY --from=site /site/.release ./public/
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 STUDIO_DEPLOYMENT=1 STUDIO_PUBLIC=/srv/public
RUN install -d -m 0700 -o studio -g studio /srv/accounts
USER studio
RUN python backend/check_sample.py
EXPOSE 8123
CMD ["python","-m","uvicorn","site_app:app","--app-dir","backend","--host","0.0.0.0","--port","8123","--no-proxy-headers","--no-access-log","--limit-concurrency","40"]
