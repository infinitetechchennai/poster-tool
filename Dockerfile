# ==============================================================================
# Stage 1: Build React + Vite Frontend
# ==============================================================================
FROM node:22-alpine AS frontend-builder

WORKDIR /build/frontend

COPY frontend/package*.json ./
RUN npm ci || npm install

COPY frontend/ ./
# Build with /static/ base so Vite asset URLs resolve through FastAPI's /static mount
RUN npx vite build --base=/static/

# ==============================================================================
# Stage 2: Production Python FastAPI Runtime
# ==============================================================================
FROM python:3.12-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=5006

WORKDIR /app

# Install minimal OS runtime libs for psycopg2 / healthchecks
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq5 \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r backend/requirements.txt

# Copy backend application & assets
COPY app.py ./app.py
COPY backend ./backend
COPY shared ./shared
COPY engine ./engine
COPY templates ./templates
COPY assets ./assets

# Copy built frontend static bundle
COPY --from=frontend-builder /build/frontend/dist ./static

# Ensure persistent runtime directories exist
RUN mkdir -p /app/data /app/output_posters /app/assets/generated-images /app/backend/database

EXPOSE 5006

CMD ["sh", "-c", "python -m backend.app.db.init_db && exec uvicorn app:app --host 0.0.0.0 --port ${PORT:-5006}"]
