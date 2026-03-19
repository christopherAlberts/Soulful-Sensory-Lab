# Soulful Sensory Lab

A production-ready sensory profiling platform for therapists and patients. Users complete a scientifically structured sensory questionnaire using a Likert scale (1–5). The system calculates sensory seeking vs avoidance scores per sensory system and generates professional PDF reports with radar charts.

## Features

- **User Roles**: Patient, Therapist (admin-created), Admin
- **Questionnaire Engine**: Likert scale (1–5), reverse scoring, weighted questions
- **Scoring System**: Seeking vs avoidance per sensory category (Visual, Auditory, Tactile, Proprioceptive, Vestibular, Olfactory, Gustatory)
- **PDF Reports**: Professional reports with radar charts and interpretations
- **Payment & Codes**: Stripe integration, access codes, therapist bulk requests
- **Dashboards**: Patient, Therapist, and Admin dashboards

## Quick Start with Docker

```bash
# Clone and enter project
cd "Soulful Sensory"

# Start all services (PostgreSQL, Backend, Frontend)
docker-compose up --build -d

# Run database migrations and seed
docker-compose exec backend npx prisma db push
docker-compose exec backend npm run db:seed
```

- **Frontend**: http://localhost:3010 or http://192.168.0.251:3010
- **Backend API**: http://localhost:3011
- **Via Cloudflare Tunnel**: https://soulfulsensorylab.streblainnovations.com (tunnel to localhost:3010)

**Cloudflare Tunnel setup:** The tunnel must point to `http://127.0.0.1:3010` (or `http://localhost:3010`). See `cloudflared-config.yml` for a sample config. The frontend must be running on port 3010 before starting the tunnel.

**If you get 403 errors:** Cloudflare may block `/admin` by default (WAF rules). In Cloudflare Dashboard → Security → WAF → Custom rules, add a rule to *Skip* or *Allow* for URI path containing `admin` (or your domain) to bypass the block.

### Demo Accounts

| Role     | Email                      | Password   |
|----------|----------------------------|------------|
| Admin    | admin@soulfulsensory.com   | password123 |
| Therapist| therapist@soulfulsensory.com | password123 |
| Patient  | patient@soulfulsensory.com  | password123 |

**Demo access code** (for patient): `DEMO-1234`

## Development Setup

### Prerequisites

- Node.js 20+
- PostgreSQL 16+
- (Optional) Docker

### Backend

```bash
cd backend
npm install
cp ../.env.example .env
# Edit .env with your DATABASE_URL

# Start PostgreSQL (or use Docker: docker-compose -f docker-compose.dev.yml up -d)
npx prisma db push
npm run db:seed
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at http://localhost:3010 and proxies API requests to the backend.

**Instant changes (hot reload):** When developing, run the frontend with `npm run dev` instead of using the Docker build. Stop the frontend container first to avoid port conflict: `docker compose stop frontend`, then run `npm run dev` from the project root or `cd frontend && npm run dev`. Changes will appear instantly in the browser.

## Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret for JWT signing |
| `STRIPE_SECRET_KEY` | Stripe API key (optional) |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret |
| `FRONTEND_URL` | Frontend URL for CORS/redirects |
| `SMTP_*` | Email configuration for code delivery |

## Project Structure

```
Soulful Sensory/
├── backend/           # Node.js + Express + Prisma
│   ├── prisma/        # Schema, migrations, seed
│   └── src/
│       ├── routes/    # API routes
│       ├── services/  # Scoring, PDF, email
│       └── middleware/
├── frontend/          # React + Vite
│   └── src/
│       ├── pages/
│       ├── components/
│       └── api/
├── docker-compose.yml
└── README.md
```

## API Overview

- `POST /api/auth/register` - Patient registration
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Current user
- `GET /api/questions` - Active questions
- `POST /api/codes/redeem` - Redeem access code
- `GET /api/questionnaire/:id` - Get questionnaire state
- `POST /api/questionnaire/:id/answer` - Submit answer
- `POST /api/questionnaire/:id/complete` - Complete & generate report
- `GET /api/reports` - List reports
- `GET /api/reports/:id/pdf` - Download PDF

## License

MIT
