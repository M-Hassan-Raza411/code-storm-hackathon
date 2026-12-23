# Backend Engineering Guide

This folder is the backend workspace for the CodeStorm Hackathon project. The official challenge and product requirements are not known yet, so **do not commit to a particular problem domain or build speculative features**. The backend must stay small, modular, secure, and easy to adapt once the challenge is announced.

## Team and responsibilities

- **Project lead:** Hassan — makes product decisions, confirms the challenge, and coordinates the team.
- **Frontend engineer:** ChatGPT — owns the React/Vite/TypeScript frontend, UI/UX, frontend architecture, and API integration contract.
- **Backend engineer:** Claude — owns backend architecture, API endpoints, data model, integrations, server-side validation, and deployment configuration.

Coordinate through this repository. Keep decisions and interface changes documented in commits or README updates rather than relying only on chat history.

## Existing frontend

The starter frontend is in `/frontend`.

- React 19 + Vite + TypeScript.
- Run locally with `cd frontend && npm install && npm run dev`.
- Build with `npm run build`.
- The API helper is in `frontend/src/lib/api.ts`.
- The frontend reads `VITE_API_BASE_URL` as its backend base URL.

Keep the frontend/backend contract stable. Agree on endpoint paths, request bodies, response shapes, and error formats before changing either side. If the contract changes, update the frontend and this document together.

## Backend principles

1. **Challenge-first:** wait for the official brief before choosing domain-specific entities, workflows, or integrations.
2. **Modular, not over-engineered:** separate routes/controllers, services, integrations, and data access only where useful. Avoid unnecessary abstractions and microservices.
3. **Frontend-independent:** expose a clear HTTP API; the frontend must not call privileged third-party APIs directly.
4. **Demo reliability:** prioritize the main judging flow, predictable errors, seed/demo data where appropriate, and graceful handling of unavailable external services.
5. **Security:** validate inputs server-side, enforce authorization, restrict CORS to the frontend origin, and never expose privileged credentials.

## Suggested structure

Adapt this to the actual challenge; do not create empty folders just to match this tree.

```text
backend/
  README.md
  src/
    routes/
    controllers/
    services/
    integrations/
    lib/
  .env.example
```

A small Vercel-compatible API implementation is preferred unless the challenge requires a different runtime. Keep handlers compatible with Vercel deployment and avoid long-running in-memory processes.

## Planned services and integrations

These are available options, **not mandatory dependencies**. Select only what the confirmed challenge needs.

| Service | Intended use | Guidance |
|---|---|---|
| Supabase | Postgres database, authentication, storage, realtime | Use server-side credentials for privileged operations. Apply Row Level Security where client access is used. |
| Gemini API | Primary AI provider for text/image understanding or structured outputs | Call from backend only. |
| OpenRouter | Optional alternative/fallback model provider | Keep provider-specific code behind a common service interface. |
| Supabase Storage | Initial option for uploaded files/images | Prefer this initially; Cloudinary is not configured. |
| Leaflet + OpenStreetMap | Maps | Add only if the challenge needs maps; respect tile usage policies and attribution. |
| Open-Meteo | Weather/rainfall data | Add only if relevant to the challenge. |

Do not assume all services are required. Confirm free-tier limits, model availability, API terms, and rate limits before relying on a provider during the live demo.

## Environment variables

Create a local `.env` file for backend development and configure the same variables in Vercel Project Settings → Environment Variables for deployment.

Start from `.env.example`. Keep real values out of Git, commits, screenshots, chat messages, and frontend bundles.

Suggested names (include only those actually used):

```env
# Public frontend origin, used for CORS
FRONTEND_ORIGIN=

# Supabase server-side configuration
SUPABASE_URL=
SUPABASE_SECRET_KEY=

# AI providers
GEMINI_API_KEY=
OPENROUTER_API_KEY=

# Optional: only if a separate storage provider is selected
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Important:
- Never use a privileged Supabase secret/service-role key in browser code or a `VITE_*` variable.
- `VITE_*` variables are exposed to the browser; only put intentionally public configuration there.
- Do not commit `.env`. Check the repository's root `.gitignore` before adding or changing ignore rules.
- Use separate, least-privilege credentials for local development and production where possible.
- If a credential is exposed, revoke/rotate it immediately.

## API contract

Use a consistent JSON response shape. Suggested convention:

Success:
```json
{
  "success": true,
  "data": {}
}
```

Error:
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "A human-readable explanation"
  }
}
```

- Use appropriate HTTP status codes.
- Validate and normalize all user input on the server.
- Return only data the frontend needs; never return secrets, internal stack traces, or provider credentials.
- Add a health endpoint (for example, `GET /api/health`) for deployment checks.
- Document endpoints and example payloads here as soon as the challenge is confirmed.

## AI integration guidance

If AI is needed, create a provider-neutral service interface (for example, `generateStructuredResult()`) and implement Gemini first. Add OpenRouter only if there is a real fallback or model-selection need.

- Keep prompts and model calls on the server.
- Validate model output against a schema before using it.
- Handle timeouts, rate limits, malformed output, and provider failures.
- Do not send unnecessary personal or sensitive information to model providers.
- Never expose model API keys to the frontend.

## File/image handling

Cloudinary has **not** been configured. Prefer Supabase Storage if uploads are required and it meets the challenge needs. Validate file type and size, use access-controlled buckets where appropriate, and avoid trusting client-provided MIME types alone.

## Working agreement with the frontend engineer

1. Claude proposes the API contract before implementing endpoints.
2. ChatGPT builds the frontend against the agreed contract, using mock data only where the endpoint is not ready.
3. Keep API base URL configuration in `VITE_API_BASE_URL`; do not hardcode deployment URLs throughout components.
4. Coordinate changes through commits. Avoid silently renaming fields or changing response shapes.
5. Hassan confirms the official challenge, scope, and final demo flow.
6. Keep the critical path working end-to-end before adding optional features.

## First tasks after the challenge is announced

1. Read the official brief and extract the required user journey and judging criteria.
2. Agree with Hassan on the smallest convincing MVP.
3. Propose the data model and API contract.
4. Identify only the external APIs actually needed; verify access and quotas.
5. Implement the health check and the critical API flow.
6. Add validation, useful error handling, and demo-safe fallbacks.
7. Deploy to Vercel and test the complete frontend-to-backend journey.

## Definition of done

- [ ] Backend starts locally and deploys successfully to Vercel.
- [ ] Required environment variables are documented; no secrets are committed.
- [ ] API contract is documented and matches the frontend.
- [ ] Main challenge workflow works end-to-end.
- [ ] Inputs are validated and errors are predictable.
- [ ] External-service failures do not silently break the demo.
- [ ] A clean demo path is tested before submission.

**Default decision until the challenge is announced:** keep the backend as a minimal, secure API foundation. Do not build a speculative product.

## Foundation status and current API contract

Run: `cd backend && npm install && cp .env.example .env && npm run dev` (Node 22+, port 3000).

| Method | Path | Auth | Success `data` |
|---|---|---|---|
| GET | `/api/health` | none | `{ "status": "ok" }` |
| GET | `/api/me` | `Authorization: Bearer <Supabase access token>` | `{ "id", "email" }` |

Error codes: `VALIDATION_ERROR` 400, `INVALID_JSON` 400, `UNAUTHORIZED` 401, `NOT_FOUND` 404, `PAYLOAD_TOO_LARGE` 413, `INTERNAL_ERROR` 500, `AI_UNAVAILABLE` 502, `SERVICE_UNAVAILABLE` 503.

Reusable pieces: `lib/http.js` (responses and errors), `lib/validate.js` (zod), `lib/auth.js` (auth guard), `integrations/supabase.js`, `integrations/ai.js` (Gemini, validated JSON output). Domain routes are added in `routes/index.js` after the brief.

Verified locally: health, 404, invalid JSON, missing token, unconfigured database and CORS preflight. Not yet tested: real Supabase and Gemini calls, and Vercel deployment (project root `backend`).

Note for frontend: `apiRequest` currently drops the error body; read `error.message` from it to show useful messages.
