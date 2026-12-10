# SupplyGuard Testing Guide

## ML Tests
```bash
pytest tests/ml -v
```

## Backend API & Django Tests
```bash
USE_SQLITE=True pytest tests/backend -v
USE_SQLITE=True python backend/manage.py test
```

## Frontend Build & Vitest
```bash
npm --prefix frontend run build
npm --prefix frontend test
```
