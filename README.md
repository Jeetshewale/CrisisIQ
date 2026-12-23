# CrisisIQ — Full-Stack Integration (v2: Auth, Map, Prioritization)

Connects your deployed CrewAI crew to a FastAPI backend and a React dashboard, with
role-based login, an OpenStreetMap live incident map, and admin prioritization controls.

```
crisisiq-fullstack/
├── backend/     FastAPI app: auth, reports, image uploads, live status via websocket
└── frontend/    React (Vite) app: login/register, citizen report form, admin console with map
```

## What's new in this version

- **Auth**: JWT-based login/register for two roles — `admin` and `public`.
- **Image uploads**: citizens can attach a real photo to their report (stored under `backend/app/uploads`, served at `/uploads/...`).
- **Live map**: OpenStreetMap (via Leaflet) showing every incident with a resolved location, color-coded by severity. Available to both roles; only admins see the full incident list alongside it.
- **Admin prioritization**: a P1–P4 button row on every incident card lets an admin override its priority, which is recorded with their username and broadcast live to everyone watching.
- **RAG Policy Agent surfaced**: the action plan modal now has a dedicated "Protocol steps (RAG Policy Agent)" and "Policy sources cited" section, pulled straight from your crew's `protocol_steps` / `source_citations` output.
- **Ownership isolation**: public users only ever see their own submitted reports (`/api/reports/mine`); only admins can list everyone's reports (`/api/reports`).

## Where the agents live

The multi-agent crew (incident analysis, prioritization and the RAG Policy Agent) is built and deployed on **CrewAI AMP**. This repository contains the platform around it: the FastAPI backend that starts the crew and tracks its progress, and the React dashboard. The backend talks to the crew through its `/kickoff` and `/status` endpoints.

## How it fits together

1. A user registers/logs in (public by default; use the admin signup code to become an admin).
2. Citizen submits a report (with optional photo) through the React form.
3. FastAPI saves it, calls your CrewAI crew's `/kickoff` endpoint, and gets back a `kickoff_id`.
4. A background task polls the crew's `/status/{kickoff_id}` endpoint every few seconds, mirroring the resolved `lat`/`lng` onto the report row as soon as they're available.
5. As soon as it completes, FastAPI stores the final Action Plan JSON and pushes a lightweight status update over a shared WebSocket.
6. Public users see their own reports update live; admins see the full incident list and live map update, and can prioritize any incident with one click.

## 1. Backend setup

```bash
cd backend
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

Edit `.env` and fill in:
- `CREWAI_BASE_URL` / `CREWAI_BEARER_TOKEN` — from your CrewAI AMP dashboard, as before.
- `JWT_SECRET_KEY` — change this to any long random string (used to sign login tokens).
- `ADMIN_SIGNUP_CODE` — a passphrase you share only with your response team; anyone who registers with this code becomes an admin. Everyone else who registers becomes a `public` user.

Run it:
```bash
uvicorn app.main:app --reload --port 8000
```

Check it's alive: `curl http://localhost:8000/health`

## 2. Frontend setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

## 3. Test it end-to-end

1. Go to `/register`. Create a **public** account (leave the admin code blank) — you'll land on the citizen report form.
2. Open a second browser (or incognito window), register again with the admin code from your `.env` — you'll land on the Admin Console.
3. As the public user, submit a report (optionally attach a photo). It should show up under "My Reports" as `running`.
4. As the admin, switch to "Live Map" to see it appear once its location resolves, or "Incident List" to see full detail and use the **P1–P4** buttons to prioritize it.
5. Click any incident card (either view) to open the full synthesized action plan, including the RAG Policy Agent's protocol steps and cited sources.

## Notes / things to adjust for your setup

- **Database**: ships with SQLite for zero-setup local testing. Swap `DATABASE_URL` in `.env` for a Postgres URL when you're ready for production.
- **CrewAI response shape**: `app/crewai_client.py` and `app/poller.py` read `status`/`state`, `result`/`output`, and expect a `location: {lat, lng}` object in the final JSON to populate the map. If your crew's output uses different field names, adjust `extract_state()` / `extract_result()` and the `_finalize()` location parsing.
- **CORS**: `FRONTEND_ORIGINS` in the backend `.env` must include whatever origin your frontend is actually served from.
- **Uploaded images**: stored on local disk under `backend/app/uploads` — fine for a demo, but swap for S3/cloud storage before any real production deployment.
- **Admin signup code**: rotate this periodically and don't commit it to a public repo — anyone with it can self-register as an admin.
- **Production**: put both behind a reverse proxy (nginx/Caddy), serve the frontend build (`npm run build` → `dist/`) as static files, and run the backend with `uvicorn`/`gunicorn` workers.

## Security notes

- Secrets live only in `.env` files, which are git-ignored. Copy `.env.example` and fill in your own values.
- The backend refuses to start without a `JWT_SECRET_KEY` of at least 32 characters.
- The admin sign-up code is compared in constant time, and admin sign-up is off when `ADMIN_SIGNUP_CODE` is empty.
- Uploads are checked by extension **and** by their first bytes (magic bytes), with a 10 MB limit, and saved under random names.
- Passwords are hashed with bcrypt (8 to 72 characters).

## Running the tests

```bash
cd backend
pip install -r requirements.txt -r requirements-dev.txt
pytest -q
```
