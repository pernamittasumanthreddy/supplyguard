# SupplyGuard Installation & Deployment Guide

## Option 1: Docker Compose (PostgreSQL + Django + Nginx Frontend)
```bash
cp .env.example .env
docker compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8000/api/v1/health/`

## Option 2: Local Development (Python 3.12 + Node 20+)
```bash
# Backend & ML setup
pip install -r requirements.txt
python -m ml.training.train_models --version v1.0.0

# Configure database (.env or USE_SQLITE=True for local fallback)
python backend/manage.py migrate
python backend/manage.py seed_supplyguard
python backend/manage.py runserver 8000

# Frontend setup
npm --prefix frontend install
npm --prefix frontend run dev
```

## Running Automated Tests
```bash
# ML + Backend API tests
pytest -v

# Frontend build & Vitest tests
npm --prefix frontend run build
npm --prefix frontend test
```
