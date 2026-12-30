# HireDesk setup

HR ticketing with two orchestrators, specialised agents and human approval gates.

## Run locally (Windows)

```powershell
# Backend (port 8010)
cd backend
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python -m app.seed
.venv\Scripts\python -m uvicorn app.main:app --port 8010

# Frontend (second terminal)
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 and pick a persona.

| Persona | Role | Try |
| --- | --- | --- |
| Asha / Marco | Employee | Chat a question, submit a request, attach a file, track, contest |
| Ravi | Manager | Approve or reject team leave |
| Priya / Tom | HR officer | Queue, assign, halt, take over, projects, knowledge |
| Nina | Payroll officer | Payroll and finance queue |
| Meera | Admin | Agents, observability, cost, quality gate, audit |

To start over, stop the API, delete `backend\hiredesk.db` (SQLite) or use a new empty database, and seed again.

## Real Claude through Portkey

Copy `backend\.env.example` to `backend\.env` and set `PORTKEY_API_KEY` (from Portkey), then **one** of:
`PORTKEY_VIRTUAL_KEY` (the virtual key / provider slug created in Portkey), or `ANTHROPIC_API_KEY` (starts with
`sk-ant-`) with `PORTKEY_VIRTUAL_KEY` left empty. These are three different values. A 403 in a run trace means the
keys were rejected. Without a Portkey key, a deterministic offline model is used and all token and cost figures are
**simulated**. Also set matching Budget Controls (spend, token and rate limits) in the Portkey dashboard.

## PostgreSQL

Create a **new, empty** database, then set `DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/hiredesk_app` in
`.env` and run `python -m app.seed`. HireDesk refuses to start on a database that has different tables of the same name.

## Full stack with Docker

```powershell
$env:POSTGRES_PASSWORD = "<choose>"; $env:JWT_SECRET = "<32+ random characters>"
docker compose up --build
```

## Single sign-on

Set `AUTH_MODE=oidc`, `OIDC_ISSUER`, `OIDC_AUDIENCE`, `OIDC_JWKS_URL` on the API and `VITE_OIDC_AUTHORITY`,
`VITE_OIDC_CLIENT_ID` on the frontend. Users are matched by email; register `<origin>/callback` as redirect URI.

## MCP server

```powershell
cd backend
$env:HIREDESK_MCP_TOKEN = "<a HireDesk access token>"; .venv\Scripts\python -m app.mcp_server          # stdio
.venv\Scripts\python -m app.mcp_server --http                                                          # :8001/mcp, Bearer token
```

Set the same `JWT_SECRET` for the API and MCP server so tokens issued by one are accepted by the other.

## Checks

```powershell
cd backend; .venv\Scripts\python -m pytest -q; .venv\Scripts\python -m evals.run
cd ..\frontend; npm run lint; npm run build
```

See [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) for requirement coverage and known gaps.
