# QueueSense AI Backend

Independent FastAPI + SQLAlchemy read-only backend foundation for QueueSense AI. The React/Vite frontend is not connected to this service yet.

## Vercel deployment preparation

This backend is prepared as a separate Vercel project from the frontend. The repository layout is:

```text
QueueSense-AI/       # GitHub repository root
├── project/         # React/Vite frontend
└── backend/         # FastAPI backend and requirements.txt
```

Use these Vercel project settings for the backend:

- **Repository:** the `QueueSense-AI` GitHub repository.
- **Root Directory:** `backend`.
- **Framework Preset:** FastAPI, detected automatically.
- **Build Command:** leave blank/default.
- **Output Directory:** leave blank/default.
- **Install Command:** leave blank/default so Vercel installs `requirements.txt`.

With `backend` as the Root Directory, Vercel discovers `app/main.py` and the top-level FastAPI instance named `app`. No `vercel.json` or wrapper entrypoint is required. This follows [Vercel's zero-configuration FastAPI deployment approach](https://vercel.com/docs/frameworks/backend/fastapi). The backend's absolute local equivalent is `E:\\QueueSense-AI\\backend\\app\\main.py`.

Set these Vercel environment variables for the backend project in Preview and Production as appropriate:

```text
DB_HOST=your-mysql-host
DB_PORT=3306
DB_NAME=queuesense_ai
DB_USER=queuesense_user
DB_PASSWORD=your-private-password
CORS_ORIGINS=https://your-frontend-domain.vercel.app
ENVIRONMENT=production
```

Add `DB_PASSWORD` only through Vercel's Environment Variables UI or CLI secret flow. Never commit `.env`, `.env.local`, or a password. Vercel's Python runtime installs the packages in `requirements.txt`; `.python-version` pins the deployment to Python 3.12.

Deploy from the repository root with the Vercel CLI after linking the intended backend project:

```powershell
vercel link
vercel env add DB_HOST preview
vercel env add DB_PORT preview
vercel env add DB_NAME preview
vercel env add DB_USER preview
vercel env add DB_PASSWORD preview
vercel env add CORS_ORIGINS preview
vercel env add ENVIRONMENT preview
vercel deploy
```

Alternatively, import the GitHub repository in Vercel and set Root Directory to `backend`. Do not use `vercel --prod` until the preview deployment has been tested. A deployment is not considered complete until `/health`, `/api/buildings`, `/api/buildings/{building_id}/floors`, and `/api/qr/{qr_code}` have been tested against the configured MySQL database.

## Requirements

- Python 3.11+
- MySQL 8+ through XAMPP or another local/server installation

## Setup

From the repository root:

```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Set the private local database password in `.env`. The expected variables are:

```text
DB_HOST=localhost
DB_PORT=3306
DB_NAME=queuesense_ai
DB_USER=queuesense_user
DB_PASSWORD=your-private-local-password
```

Do not commit `.env` or place a real password in source code. The backend does not create, alter, or delete tables on startup; it connects to the existing schema only.

## Run

```powershell
uvicorn app.main:app --reload
```

The API will be available at `http://127.0.0.1:8000`. Swagger UI is at `/docs`; ReDoc is at `/redoc`; health is at `/health`.

`GET /health` executes `SELECT 1`, so it verifies the configured database connection before returning success.
If required database variables are missing, `/health` returns `503` with a configuration error; database query failures also return `503` without exposing credentials.

## API endpoints

The initial read-only routes are under `/api`:

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/buildings` | List active buildings. |
| `GET` | `/api/buildings/{building_id}/floors` | List active floors for a building. |
| `GET` | `/api/qr/{qr_code}` | Validate an enabled QR code and return building/floor details. |

Earlier `/api/v1` routes remain in the codebase for the later write/integration phase, but they are not connected to the frontend yet.

The existing `/api/v1` routes include:

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/v1/qr-locations` | Register a QR location; reserved for a future protected admin flow. |
| `POST` | `/api/v1/qr-locations/validate` | Validate an enabled QR code. |
| `POST` | `/api/v1/check-ins` | Create a voluntary check-in from a QR code and opaque anonymous session ID. Switching location checks out the prior active location. |
| `POST` | `/api/v1/check-ins/{check_in_id}/checkout` | Manually check out an active check-in. |
| `GET` | `/api/v1/check-ins/active/{session_id}` | Return the active check-in for an anonymous session, if any. |
| `POST` | `/api/v1/check-ins/expire` | Mark expired active check-ins as expired. |
| `GET` | `/api/v1/crowd/summary` | Return building and floor crowd estimates. |
| `GET` | `/api/v1/crowd/buildings` | Return active counts and capacity estimates by building. |
| `GET` | `/api/v1/crowd/floors` | Return active counts and capacity estimates by floor. |

Crowd percentages are configured-capacity estimates based only on voluntary active QR check-ins. They are not sensor measurements, GPS positioning, or physical headcounts.

## Test

The current automated tests use dependency-overridden temporary databases and never require production credentials:

```powershell
pytest -q
```

The current tests cover QR validation, disabled QR rejection, check-in creation, duplicate prevention, manual checkout, expiry, and removal of expired records from crowd counts. The local MySQL smoke test should be run separately with the private `.env` configured.

## Current security boundary

This is a backend foundation, not a production-authenticated service. It deliberately stores only opaque anonymous session references and no private student profile fields. Before production use, add authentication/authorization, QR registration permissions, rate limiting, audit logging, CSRF/origin policy as appropriate, and database migrations/RLS-equivalent controls.
