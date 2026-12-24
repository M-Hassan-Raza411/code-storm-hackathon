# AAB backend

Express 5 API for the AAB Karachi Water & Rain Network. It handles report persistence, evidence metadata, votes, comments, tanker requests, AI-assisted triage and protected admin operations.

- Production API: `https://codestorm-backend.vercel.app/api`
- Health check: `GET /api/health`
- Frontend: `https://codestorm-frontend.vercel.app`

## Requirements and local setup

- Node.js 22 or newer
- npm
- Supabase project with the migrations below applied
- Gemini API key for AI-assisted triage (optional; core report submission continues if AI analysis is unavailable)

```bash
npm install
cp .env.example .env
npm run dev
```

The local server starts on port `3000` by default. Test it with:

```bash
curl http://localhost:3000/api/health
```

## Environment variables

| Variable | Purpose |
| --- | --- |
| `PORT` | Local Express port; defaults to `3000`. |
| `FRONTEND_ORIGIN` | Comma-separated allowed frontend origins. Include local Vite and the production frontend. |
| `SUPABASE_URL` | Supabase project URL. |
| `SUPABASE_PUBLISHABLE_KEY` | Public Supabase key used for RLS-aware requests. |
| `SUPABASE_SECRET_KEY` | Server-only Supabase secret key for privileged admin operations and signed media URLs. Never expose it to the frontend. |
| `ADMIN_EMAILS` | Comma-separated exact email addresses authorized for admin endpoints. |
| `GEMINI_API_KEY` | Optional server-side Gemini key for report triage. |
| `GEMINI_MODEL` | Optional Gemini model override if supported by the integration. |

Use `.env.example` as the template. Keep real `.env` files out of Git. Never prefix backend secrets with `VITE_` or send them to the browser.

## API conventions

All routes are mounted below `/api`. Responses use a success envelope (`{ success, data }`) or an error envelope (`{ success: false, error: { code, message } }`). Authenticated routes expect a Supabase access token in the `Authorization: Bearer <token>` header. Validation is performed with Zod and write endpoints are rate-limited.

### Health and session

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Service health. |
| `GET` | `/api/me` | Signed in | Current authenticated user. |

### Community reports

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/reports` | Public | List reports; supports type, status, severity, text query and limit filters. |
| `GET` | `/api/reports/:id` | Public | Report detail, media metadata and status history. |
| `POST` | `/api/reports` | Signed in | Create a report with optional photo. |
| `POST` | `/api/reports/triage` | Signed in | Request advisory AI triage. |
| `POST` | `/api/reports/:id/vote` | Public, rate-limited | Add a community support vote. |
| `GET` | `/api/reports/:id/comments` | Public | List report discussion comments. |
| `POST` | `/api/reports/:id/comments` | Signed in | Add a comment. |
| `POST` | `/api/reports/:id/proof` | Admin | Upload after-fix evidence for a resolved report. |

A report requires an issue type, area label, description, latitude, longitude and severity. The API accepts optional JPEG, PNG or WebP photo data; decoded image size is limited to 8 MiB. Photos are stored in the `report-photos` Supabase Storage bucket and metadata is written to `report_media`.

### Tanker requests

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/reports/tankers` | Public | View the public request queue. |
| `POST` | `/api/reports/tankers` | Public, rate-limited | Create a tanker request. |

Public responses intentionally omit private requester contact details.

### Admin operations

All admin endpoints require a valid Supabase session and an email included in `ADMIN_EMAILS`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/admin/me` | Confirm admin identity. |
| `GET` | `/api/admin/reports` | Retrieve the moderation queue. |
| `PATCH` | `/api/admin/reports/:id` | Update report status and/or severity. |
| `GET` | `/api/admin/reports/tankers` | Retrieve tanker requests for dispatch management. |
| `PATCH` | `/api/admin/reports/tankers/:id` | Update assignment, status, ETA, driver and truck details. |

## Supabase setup and migrations

Apply the SQL files in `supabase/migrations/` to the target Supabase project, in this exact order:

1. `001_reports.sql`
2. `002_paani_alert_schema_and_storage.sql`
3. `003_reports_api_compatibility_and_history_security.sql`
4. `004_paani_civic_features.sql`
5. `005_tanker_public_insert_policy_fix.sql`
6. `006_public_report_api_table_grants.sql`
7. `007_enforce_admin_email_domains.sql`
8. `008_report_comments.sql`\n9. `009_community_water_checks.sql`

Do not skip or reorder migrations. They create/extend report tables, media storage policies, status history, civic features, public API grants, email-domain enforcement, community comments and waterlogging check-ins. Apply them to a development Supabase project before production changes.

## Vercel deployment

The backend Vercel project root is `backend`. The repository includes `api/[...path].js` and `vercel.json` for Express routing. Deploy the backend separately from the frontend and set the server environment variables in the Vercel project settings.

The frontend should set `VITE_API_BASE_URL` to the backend origin (for example `https://codestorm-backend.vercel.app`); the client appends `/api`. Keep `FRONTEND_ORIGIN` aligned with the deployed frontend origin and local development origin.

## Security model

- Public read access is limited to intended community data. Private requester contact details are not returned by public tanker endpoints.
- Citizen report creation and triage require authentication. Admin proof uploads and admin mutations require admin authorization.
- Admin authorization is checked by the API using the verified Supabase user and `ADMIN_EMAILS`; a client-side route guard alone is not security.
- Supabase secret/service credentials and Gemini credentials remain server-side only.
- Write routes use request validation and rate limits. CORS rejects origins not in `FRONTEND_ORIGIN`.

## AI and trust boundaries

Gemini output is an advisory classification/summary/urgency and may include spam or duplicate hints. It must not automatically verify, reject or resolve a report. A report is considered verified only after an authorized human review changes its status.

The product does not integrate directly with municipal dispatch systems. The tanker feature is a community queue with operator-managed assignment information, not live vehicle GPS tracking.


## Community water checks

Apply `009_community_water_checks.sql` after the existing migrations. It creates a service-role-only table for one latest check-in per browser-generated voter key and waterlogging report. The public API accepts `still_flooded`, `receding`, or `clear`, then returns aggregate counts and the latest check timestamp. These are community signals, not official road-clearance confirmations.
