# Production Deployment Checklist

- [ ] Set a strong random `DJANGO_SECRET_KEY` and `DJANGO_DEBUG=False`.
- [ ] Configure `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, and `USE_SQLITE=False`.
- [ ] Restrict `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, and `CSRF_TRUSTED_ORIGINS` to production domains.
- [ ] Run `python backend/manage.py migrate` and `python -m ml.training.train_models`.
- [ ] Build frontend bundle via `npm --prefix frontend run build` or `docker compose up --build`.
