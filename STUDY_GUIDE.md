# JobTrack: study guide (read this before you put it on your CV)

You must be able to explain every line of this project. In an interview, "tell me about this
project" is guaranteed. Work through this guide over 3–4 days; change the code yourself as you go.

## Day 1: Run it and read the backend
1. Run the backend and open `http://localhost:8000/docs`. Try every endpoint from Swagger.
2. Read these files in order, and say out loud what each one does:
   - `backend/app/config.py`: settings read from environment variables (why? so secrets are not in code)
   - `backend/app/db.py`: SQLAlchemy engine, session, `get_db` dependency (opens a session per request and always closes it)
   - `backend/app/models.py`: `User` and `Application` tables, one-to-many relationship, `Status` enum
   - `backend/app/schemas.py`: Pydantic models = request/response validation (why separate from models?)
   - `backend/app/security.py`: bcrypt hashing, JWT create/verify, `current_user` dependency
   - `backend/app/routers/*.py`: the endpoints

**Exercise:** add a `salary` field (optional integer) to applications: model → schema → test.

## Day 2: Auth and security (most-asked interview topic)
Be ready to answer:
- *Why hash passwords with bcrypt and not just SHA-256?* Bcrypt is slow on purpose and salted, so brute-forcing a leaked hash takes far longer.
- *What is inside a JWT?* Header, payload (`sub` = user id, `exp` = expiry) and signature. It is signed, **not encrypted**, so never put secrets in it.
- *How does the server know who is calling?* `current_user` decodes the token from the `Authorization: Bearer ...` header.
- *Why return 404 (not 403) for another user's application?* So attackers cannot learn which IDs exist.
- *Where is the token stored in the frontend?* localStorage. Trade-off: simple, but exposed to XSS. The alternative is httpOnly cookies.

**Exercise:** make tokens expire after 5 minutes (`TOKEN_MINUTES`) and watch the frontend log you out.

## Day 3: Frontend and data flow
- `frontend/src/api.js`: one place that adds the token and turns HTTP errors into exceptions
- `Dashboard.jsx`: state (`useState`), loading data when filters change (`useEffect` + `useCallback`)
- Follow one click from start to finish: change a status → `api.update` → `PATCH /api/applications/{id}` → database → `load()` refreshes the list and stats.

**Exercise:** add a "Notes" column to the table, or a button that sorts by date.

## Day 4: Tests, Docker, CI
- Run `python -m pytest -q` in `backend`. Read `tests/test_api.py`: each test is one requirement.
- `docker-compose.yml`: 3 services (Postgres, FastAPI, Nginx + React). Nginx serves the React build and forwards `/api` to the backend.
- `.github/workflows/ci.yml`: on every push, GitHub runs the backend tests, builds the frontend and builds the Docker images.

**Exercise:** start Docker Desktop, run `docker compose up --build`, open `http://localhost:8080`.

## How to describe it in an interview (30 seconds)
"I built JobTrack because I was sending many applications and couldn't see which ones got answers.
It's a FastAPI + PostgreSQL backend with JWT auth and per-user data isolation, a React frontend,
and it runs with Docker Compose behind Nginx. Seven pytest tests cover auth, CRUD, isolation and
stats, and GitHub Actions runs them on every push. The hardest part was ___ (fill in from your own experience while you work through it)."

## Publish it
1. Create an empty public repo on GitHub named `jobtrack`.
2. In this folder: `git remote add origin https://github.com/drsh0911-a11y/jobtrack.git` then `git push -u origin main`.
3. Optional: deploy it free on Render or Railway and put the live link in the README.
