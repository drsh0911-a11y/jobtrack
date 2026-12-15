# JobTrack: Job Application Tracker

A full-stack web app for tracking job applications: log every application, move it through
**wishlist → applied → interview → offer / rejected**, and see your response rate at a glance.

I built it because I was sending dozens of applications as a fresh graduate and had no clear
view of which ones got answers.

## Features
- Sign-up and login with **JWT** authentication and **bcrypt** password hashing
- Create, edit, delete applications; change status inline
- Search by company or role, filter by status, server-side pagination
- Stats: count per status and **response rate** (answered ÷ sent)
- Each user can only see and change their own data (returns 404 for other users' IDs)

## Tech stack
| Layer | Tools |
|---|---|
| Backend | Python, FastAPI, SQLAlchemy 2.0, Pydantic, PyJWT, bcrypt |
| Database | PostgreSQL (Docker) · SQLite for local dev and tests |
| Frontend | React 18, Vite, plain CSS |
| DevOps | Docker, Docker Compose, Nginx reverse proxy, GitHub Actions CI |
| Testing | pytest + FastAPI TestClient (auth, CRUD, data isolation, filters, stats, validation) |

## Architecture
```
Browser ──> Nginx (React build) ──/api──> FastAPI ──> PostgreSQL
```

## API
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account → JWT |
| POST | `/api/auth/login` | Log in (form data) → JWT |
| GET | `/api/applications?status=&q=&page=&size=` | List, filter, search, paginate |
| POST | `/api/applications` | Create |
| GET / PATCH / DELETE | `/api/applications/{id}` | Read / update / delete |
| GET | `/api/applications/stats` | Counts per status and response rate |

Interactive docs: `http://localhost:8000/docs` (Swagger UI).

## Run it
**With Docker (everything):**
```bash
docker compose up --build
# open http://localhost:8080
```

**Locally (for development):**
```bash
cd backend
python -m venv .venv && .venv\Scripts\activate   # Windows
pip install -r requirements.txt
uvicorn app.main:app --reload                     # http://localhost:8000

cd ../frontend
npm install
npm run dev                                       # http://localhost:5173
```

**Tests:**
```bash
cd backend && python -m pytest -q
```
