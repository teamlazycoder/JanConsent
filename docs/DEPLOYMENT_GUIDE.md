# Jan Consent — Deployment Guide

## Prerequisites
- Docker & Docker Compose
- An OpenRouter API key (https://openrouter.ai)
- A PostgreSQL instance (or use Docker Compose)

---

## 1. Local Development

### Backend
```bash
cd server
cp ../.env.example ../.env
# Fill in your OPENROUTER_API_KEY and DB credentials in .env
npm install
node ../database/migrate.js   # run DB migrations
node ../database/seeders/seed_lenders.js  # seed lender data
npm run dev
```

### Frontend
```bash
cd client
npm install
npm run dev
```

App runs at: `http://localhost:5173`  
API runs at: `http://localhost:5000`

---

## 2. Docker Compose (Recommended)

```bash
# Copy and fill env file
cp .env.example .env
# Edit .env — set OPENROUTER_API_KEY, DB_PASSWORD, JWT_SECRET

# Build and start everything
docker compose -f docker/docker-compose.yml up -d

# Run migrations (first time only)
docker compose -f docker/docker-compose.yml exec backend node database/migrate.js

# Seed lenders
docker compose -f docker/docker-compose.yml exec backend node database/seeders/seed_lenders.js
```

App runs at: `http://localhost:80`

---

## 3. Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `OPENROUTER_API_KEY` | ✓ | Your OpenRouter key |
| `OPENROUTER_MODEL` | — | Default: `anthropic/claude-3.5-sonnet` |
| `DB_HOST` | ✓ | PostgreSQL host |
| `DB_PASSWORD` | ✓ | PostgreSQL password |
| `JWT_SECRET` | ✓ | Random secret for JWT signing |
| `REDIS_URL` | — | Redis URL (optional; disables caching if absent) |
| `CLIENT_URL` | — | Frontend URL for CORS (default: http://localhost:5173) |


