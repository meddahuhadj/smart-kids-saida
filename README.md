# SMART KIDS SAÏDA

Unified digital education & inter-municipal competition platform for the public libraries of the Wilaya of Saïda, Algeria.

**Primary language: Arabic (RTL)** · **Additional: French, English**

## Architecture
- One unified web application (modular monolith)
- One shared authentication system (JWT + Argon2id + RBAC)
- One central backend (FastAPI, Python)
- One PostgreSQL database (SQLAlchemy, Alembic)
- Shared users, municipalities, libraries, devices
- Independent functional modules sharing APIs
- Offline-first PWA (Workbox, IndexedDB, sync queue)
- Android 11 tablet-first, touchscreen UI

## Modules
1. Central Administration
2. Digital Library
3. E-Learning
4. Educational Games
5. SMART KIDS CHAMPIONS (integrated competition module)
6. Virtual Classrooms & Zoom
7. Children Management
8. Library & Municipality Management
9. Device Management
10. Rewards & Certificates
11. Statistics & Reporting
12. Notifications & Communication

## Quick Start (Development)

### Prerequisites
- Docker & Docker Compose
- Node.js 18+ and Python 3.11 (for local dev without Docker)

### With Docker Compose
```bash
# 1. Configure environment
cp .env.example .env
# Edit .env with your secrets (SECRET_KEY, POSTGRES_PASSWORD, etc.)

# 2. Start all services
docker compose up -d --build

# 3. Run database migrations
docker compose exec backend alembic upgrade head

# 4. Seed initial data (5 pilot municipalities + super admin)
docker compose exec backend python -m app.seeds.run

# 5. Access the platform
# Frontend: http://localhost:5173
# Backend API: http://localhost:8000
# API docs: http://localhost:8000/docs
# PostgreSQL: localhost:5432
```

### Local development (without Docker)

Backend:
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate   # Windows
pip install -r requirements.txt
cp ../.env.example .env
alembic upgrade head
python -m app.seeds.run
uvicorn app.main:app --reload
```

Frontend:
```bash
cd frontend
npm install
npm run dev
```

## Project Structure
```
smart-kids-saida/
  frontend/          # React + TypeScript + Vite + Tailwind (PWA)
  backend/           # FastAPI + SQLAlchemy + Alembic
  database/          # Migrations & seed data
  infrastructure/    # Docker, Nginx, backups
  documentation/     # Architecture, API, deployment, user guides
  docker-compose.yml
  .env.example
  README.md
```

## Security
- Argon2id password hashing
- JWT access + secure refresh tokens
- Role-Based Access Control enforced on backend
- Secrets never exposed to frontend
- HTTPS in production
- Audit logs for all administrative actions

## License
Internal institutional project — Central Public Library of Saïda.
