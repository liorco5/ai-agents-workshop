# Student Power — MVP 1 (Web App Foundation & Demand Aggregation)

Student Power is a student purchasing-power platform that aggregates individual student demand into collective group-buying campaigns. Built as a **Modular Monolith** so autonomous LangGraph AI agents (Market Research, Outreach, Negotiation, Verification) can be plugged in cleanly in Phase 2+.

## Tech Stack
- **Backend:** Python 3.12, FastAPI, SQLAlchemy 2.0, SQLite (PostgreSQL-ready via `DATABASE_URL`), PyJWT + bcrypt.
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
- The SQLite database (`backend/student_power.db`) is automatically initialized and seeded on first startup.
- Interactive OpenAPI docs: `http://localhost:8000/docs`
- Demo student account (seeded): `demo@mta.ac.il` / `Student123!`

### 2. Start the Frontend (React + Vite)
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
- Frontend dev server runs at `http://localhost:5173` and proxies `/api` requests to `http://127.0.0.1:8000`.

### 3. Running Backend Tests
```bash
cd backend
.venv/bin/pytest -v
```