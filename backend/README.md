# Paani Alert — Backend Engineering Guide

This is the backend workspace for **Paani Alert**, a Karachi water and rainfall intelligence product built for CodeStorm 2026.

## Team ownership

- **Hassan — project lead:** product decisions, scope, judging/demo priorities.
- **ChatGPT — frontend engineer:** React/Vite UI, map experience, responsive UX and frontend API integration.
- **Claude — backend engineer:** Vercel API, Supabase schema/auth/storage, AI integrations, validation and deployment.

Coordinate through commits. If an endpoint or field changes, update this guide and notify the frontend engineer in the same commit.

## Product promise and trust model

Paani Alert helps residents understand local water issues by combining:
1. Community-submitted observations (waterlogging, water shortage, blocked drains).
2. Location and timestamp context.
3. Weather/rainfall forecast context.
4. A future verification/moderation workflow.

**Do not represent a community report as a verified incident, official alert, road closure, or emergency instruction.** The current frontend contains explicitly labelled illustrative demo markers and session-only reports. Do not turn those samples into production seed incidents or imply they are live. Keep source, status, submitted_at, verified_at and confidence distinct.

Weather forecasts are model output, not street-level flood prediction. Open-Meteo is currently used by the frontend without an API key for Karachi current conditions and hourly rain probability. Attribute the source and handle outages gracefully.

## Existing architecture

- Frontend: `/frontend` — React 19, Vite 7, TypeScript, Leaflet / React-Leaflet and Lucide.
- Frontend API helper: `frontend/src/lib/api.ts`.
- Frontend backend URL: `VITE_API_BASE_URL` (browser-visible URL only).
- Backend: Node/Vercel-compatible API under `/backend`.
- Hosting: Vercel. Keep the backend deployable independently with Vercel project root `backend`; frontend project root remains `frontend`.

## Private API credentials — read this first

The project lead maintains a **separate private GitHub repository** named `codestorm-env`:

`https://github.com/M-Hassan-Raza411/codestorm-env`

Hassan has explicitly authorized both AI engineers to use the APIs documented there for this CodeStorm project. Claude should open that private repository using its authorized GitHub connection and read its README. ChatGPT has the same project authorization and can inspect it through the connected GitHub integration when required.

**Important handling rules:**
- The private env repository is a credential source, not a dependency or submodule. Never copy its README or actual credential values into this repository.
- Never paste keys into chat, commits, source files, screenshots, issue comments, frontend code, `VITE_*` variables, or deployment logs.
- Retrieve only the credential needed for the current integration. Configure it as a Vercel environment variable or local ignored `.env` value. Do not echo it in terminal output.
- The repository currently documents a Supabase **publishable** key and project URL. A publishable key is not a privileged server key. If server-side privileged operations are required, Hassan must create/provide a Supabase secret/service-role credential through a secure channel and add it directly to Vercel. Do not assume it exists in `codestorm-env`.
- The private repo is still a less-than-ideal secret store. Do not broaden its access. Recommend rotating any credential that may have been exposed to an unintended person.

### Available integrations in `codestorm-env`

| Integration | Environment variable | Intended use | Guidance |
|---|---|---|---|
| Supabase project URL | `SUPABASE_URL` | Postgres/Auth/Storage | Use the URL from the private env repo. |
| Supabase publishable key | `SUPABASE_PUBLISHABLE_KEY` | Browser-safe Supabase client with RLS | Public by design; never bypass RLS. |
| Supabase secret key | `SUPABASE_SECRET_KEY` | Server-only privileged operations | Not currently documented in env repo; ask Hassan to provision securely if needed. |
| Gemini | `GEMINI_API_KEY` | AI classification / structured image-text analysis | Backend only; validate output. |
| OpenRouter | `OPENROUTER_API_KEY` | Optional model fallback | Use only if Gemini fails or a specific model is required. |
| Resend | `RESEND_API_KEY` | Optional email notifications | Do not block report submission on email. |
| UploadThing | `UPLOADTHING_TOKEN` | Optional image upload | Use only if needed; Supabase Storage is preferred if bucket policies are ready. |
| MapTiler | `MAPTILER_API_KEY` | Optional hosted map tiles | Current frontend uses OSM tiles; do not add another map dependency unless necessary. |
| OpenTopography | `OPENTOPOGRAPHY_API_KEY` | Optional elevation/terrain context | Not required for MVP; do not imply it predicts street flooding. |

No need to use every key. For the overnight MVP, prioritize Supabase + Gemini. Weather (Open-Meteo), Leaflet/OSM and Photon place search require no key in the current frontend. Public map/geocoding endpoints have usage policies and are not guaranteed high-volume production services.

## Environment setup

Use `backend/.env.example` as the variable-name reference. Keep local `.env` untracked. Configure production values in Vercel Project Settings → Environment Variables for the backend project. Add only variables actually used.

Suggested local setup:

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Use server-only variables without the `VITE_` prefix. Only public configuration belongs in the browser. Never put Gemini, OpenRouter, Resend, UploadThing tokens or Supabase secret keys into frontend variables.

## MVP data model

Use a compact schema and migrations. Suggested `reports` fields:

- `id` UUID primary key
- `type` enum: `waterlogging`, `water_shortage`, `drain_blockage`
- `description` text (length-limited)
- `area_label` text
- `latitude`, `longitude` numeric with geographic range checks
- `severity` enum: `low`, `medium`, `high` (user estimate, not AI truth)
- `status` enum: `submitted`, `under_review`, `verified`, `resolved`, `rejected`
- `source` enum: `community`, `admin`, `demo`
- `image_path` nullable storage object path (not a public URL with secrets)
- `ai_category`, `ai_summary`, `ai_confidence` nullable, clearly marked as machine-generated
- `created_at`, `updated_at`, `verified_at` timestamps

Add indexes for `created_at`, `status`, `type` and a geospatial index if PostGIS is enabled. Apply Row Level Security. Anonymous users may create reports with strict validation and limited rate; public reads should expose only approved/sanitized fields. Never expose reporter email/phone or internal moderation notes in public responses.

## Frontend API contract — implement this contract

Base URL is configured with `VITE_API_BASE_URL`. JSON success/error envelope:

```json
{ "success": true, "data": {} }
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Explain the issue" } }
```

### 1. Health

`GET /api/health`

```json
{ "success": true, "data": { "status": "ok" } }
```

### 2. List reports

`GET /api/reports?type=waterlogging&status=verified&limit=50`

Return public-safe fields, newest first:

```json
{
  "success": true,
  "data": {
    "reports": [{
      "id": "uuid",
      "type": "waterlogging",
      "area": "Gulshan-e-Iqbal",
      "description": "Water accumulated near the junction",
      "latitude": 24.92,
      "longitude": 67.09,
      "severity": "medium",
      "status": "submitted",
      "source": "community",
      "createdAt": "2026-12-24T18:00:00Z"
    }]
  }
}
```

### 3. Create report

`POST /api/reports`

Request:

```json
{
  "type": "waterlogging",
  "area": "Gulshan-e-Iqbal, Block 7",
  "description": "Water has accumulated near the crossing.",
  "latitude": 24.925,
  "longitude": 67.09,
  "severity": "medium"
}
```

Response: `201` with `{ "success": true, "data": { "report": { ... } } }`. Validate required fields, maximum description length, coordinate ranges, enums and request size. Add rate limiting / abuse controls. For the hackathon, avoid requiring sign-in before a basic community report unless the product lead requests it.

### 4. AI classification (optional, only if time permits)

`POST /api/reports/classify`

Accept either a report description or an uploaded image reference already stored in Supabase Storage. Use Gemini first; OpenRouter is an optional fallback. Return strict structured JSON: `category`, `summary`, `suggestedSeverity`, `confidence`, `safetyNote`. Label all output as AI-assisted and require human review before any status becomes `verified`. Do not accept arbitrary remote image URLs from users (SSRF risk).

### 5. Optional upload

Prefer a signed upload flow or server-issued Supabase Storage upload policy. Validate actual file content/type and size, strip EXIF location metadata if appropriate, and keep buckets private until a safe public-display policy is defined. UploadThing is available as an alternative, not a requirement.

## AI implementation rules

- Keep all model calls and prompts server-side.
- Use Gemini for image/report classification only after the basic report workflow works.
- Ask for JSON output and validate it with the existing Zod validation layer.
- Never let model output auto-verify a report, issue an emergency alert, or declare a road closed.
- Use timeouts, bounded retries, rate limits and graceful fallbacks.
- Send only the minimum necessary report data to the model.

## Security, reliability and UX requirements

- CORS allow only the deployed frontend origin plus localhost development.
- Validate and normalize all input server-side; use Zod schemas.
- Enforce Supabase RLS; use a server secret only when necessary.
- Never log tokens, full uploaded image contents, or personal data.
- Return stable HTTP status codes and the JSON envelope above.
- Health check must not reveal environment values or internal service diagnostics.
- External weather/AI/storage failure must not break viewing existing reports.
- Distinguish `submitted` from `verified`; include source and timestamps in the UI.
- Do not manufacture live incidents. Demo data must remain labelled demo.

## Current frontend behavior

- Karachi map, Photon place search, OpenStreetMap tiles and Open-Meteo current/hourly forecast.
- Demo markers are explicitly illustrative.
- New reports are currently stored only in frontend component state (session only); they are not persisted or uploaded.
- Map click selects report coordinates.
- Claude should implement the API above, then tell ChatGPT when `GET /api/reports` and `POST /api/reports` are deployed so the frontend can switch from session demo mode to real persistence.
- The frontend should display clear loading, empty, offline and submission states.

## Definition of done

- [ ] Vercel backend deploy succeeds from project root `backend`.
- [ ] `GET /api/health` works.
- [ ] `GET /api/reports` returns public-safe rows and supports filters.
- [ ] `POST /api/reports` validates and persists reports.
- [ ] RLS and rate limiting prevent abuse and private-data exposure.
- [ ] No credentials are committed or returned to the browser.
- [ ] AI classification is optional, schema-validated and never auto-verifies.
- [ ] Frontend-to-backend create/list flow is tested end-to-end.
- [ ] Demo data and live community reports are visibly distinguished.

## Backend status: reports API (note for frontend)

`GET /api/reports` and `POST /api/reports` are implemented but **not deployed yet**. Keep session demo mode until the deployed URL is confirmed.

- Send lowercase values: `waterlogging` | `water_shortage` | `drain_blockage`, severity `low` | `medium` | `high`.
- Coordinates must be within latitude 24.5-25.7, longitude 66.5-67.8.
- Errors: `VALIDATION_ERROR` 400, `RATE_LIMITED` 429, `DATABASE_UNAVAILABLE` 502, `SERVICE_UNAVAILABLE` 503. Show `error.message`; `apiRequest` currently drops it.
- Reads exclude `rejected`. New reports are always `submitted` / `community`.

Setup: run `supabase/migrations/001_reports.sql` in the Supabase SQL editor, then deploy with Vercel root `backend` and set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `FRONTEND_ORIGIN`. No secret key is needed.

Rate limits: 10 creates per 10 minutes per IP (per server instance) and 30 per minute overall (database trigger).

Tested with a mock Supabase (API) and an in-process Postgres (migration and RLS). Not tested against the real Supabase project or Vercel.
