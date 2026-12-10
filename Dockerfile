FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app:/app/backend

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends build-essential libpq-dev && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY backend ./backend
COPY ml ./ml

EXPOSE 8000

CMD ["sh", "-c", "python backend/manage.py migrate && python backend/manage.py seed_supplyguard && gunicorn config.wsgi:application --chdir /app/backend --bind 0.0.0.0:8000 --workers 3"]
