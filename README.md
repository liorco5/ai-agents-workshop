# Student Power — MVP 1 (Web App Foundation & Demand Aggregation)

Student Power is a student purchasing-power platform that aggregates individual student demand into collective group-buying campaigns. Built as a **Modular Monolith** so autonomous LangGraph AI agents (Market Research, Outreach, Negotiation, Verification) can be plugged in cleanly in Phase 2+.

## Tech Stack
- **Backend:** Python 3.12, FastAPI, SQLAlchemy 2.0, SQLite (local) / PostgreSQL (Render via `DATABASE_URL` + `psycopg2-binary`), PyJWT + bcrypt.
- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, full Hebrew RTL (`dir="rtl"`).

## Running Locally

### 1. Start the Backend (FastAPI + SQLite)
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
- The SQLite database (`backend/student_power.db`) is automatically initialized and seeded on first startup when `DATABASE_URL` is unset.
- Interactive OpenAPI docs: `http://localhost:8000/docs`
- Demo student account (seeded): `demo@mta.ac.il` / `Student123!`

### 2. Start the Frontend (React + Vite)
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
- Frontend defaults to `VITE_API_URL || "http://localhost:8000"`.

### 3. Running Tests & Production Build
```bash
# Backend tests
cd backend && .venv/bin/pytest -v

# Frontend TypeScript check + production bundle
cd frontend && npm run build
```

## Production Deployment (Render + Vercel)

### Backend on Render (Web Service + PostgreSQL)
- **Root Directory:** `backend`
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Environment Variables:**
  - `DATABASE_URL` — Render PostgreSQL Internal Database URL (`postgres://` is automatically normalized to `postgresql://`)
  - `SECRET_KEY` — strong random JWT signing secret
  - `ALLOWED_ORIGINS` — comma-separated frontend origins (e.g. `https://your-app.vercel.app`)

### Frontend on Vercel
- **Root Directory:** `frontend`
- **Framework Preset:** Vite (`npm run build`, output directory `dist`)
- **Environment Variables:**
  - `VITE_API_URL` — your Render Web Service URL (e.g. `https://student-power-api.onrender.com`)