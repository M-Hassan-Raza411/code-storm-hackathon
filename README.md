# AAB — Karachi Water & Rain Network

AAB is a community-powered civic reporting product for Karachi. It gives residents one place to report water and rain-related problems, understand nearby community reports, and follow the status of local response activity.

**Live application:** https://codestorm-frontend.vercel.app/  
**Admin console:** https://codestorm-frontend.vercel.app/admin  
**API health:** https://codestorm-backend.vercel.app/api/health

## What AAB does

- **Report an issue:** authenticated residents can report pipe leaks, flooded streets, open manholes, drainage blockages and water shortages. Reports include a neighbourhood/landmark, map or GPS coordinates, severity, water depth where relevant, a description and an optional photo.
- **Community feed:** browse submitted reports, filter by area and status, support reports, and participate in report discussions when signed in.
- **Live map:** explore community observations and their current moderation status. Demo scenarios are visibly labelled and are not stored as real reports.
- **Weather context:** view current conditions and a short forecast for Karachi.
- **Tanker requests:** submit or join neighbourhood requests and view queue information. Dispatch details are shown only when an operator supplies them.
- **Admin operations:** authorized admins review reports, prioritize urgent cases, update status, inspect AI suggestions and manage tanker assignments.
- **Offline support:** report drafts can be queued on the device and retried when connectivity returns.
- **Accessibility and installability:** responsive layouts, English/Urdu interface, light/dark themes and an installable PWA shell.

## Product flow

1. A resident browses the city overview, community feed, map or weather page.
2. To submit a report, the resident signs in or creates an account, then opens the dedicated **Report issue** page.
3. The resident selects a location, describes the issue and optionally attaches a photo.
4. The API stores the report and media metadata. The report remains unverified until an authorized admin reviews it.
5. Admins triage and update the report. The public feed and map reflect the saved status.

## Repository layout

```text
.
├── frontend/                 # React 19, Vite and TypeScript client
│   ├── src/components/        # Citizen, admin and feature screens
│   ├── src/lib/               # API client, Supabase client and demo data
│   └── src/styles/            # Global and feature styling
└── backend/                  # Express 5 API deployed on Vercel
    ├── api/                   # Vercel serverless entry points
    ├── src/routes/            # Report and admin endpoints
    ├── src/integrations/      # Supabase and Gemini integrations
    └── supabase/migrations/   # Ordered database migrations
```

## Run locally

Requirements: Node.js 22 or newer and an accessible Supabase project.

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Configure the variables in `frontend/.env` as described in [frontend/README.md](./frontend/README.md).

### Backend

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Configure server-only credentials as described in [backend/README.md](./backend/README.md). The frontend expects the API base URL to point to the backend origin; the client adds the `/api` path itself.

## Deployment

The frontend and backend are separate Vercel projects. Set each project's root directory to `frontend` or `backend` respectively, and configure its environment variables in Vercel. The frontend uses the production API at `https://codestorm-backend.vercel.app` by default through `VITE_API_BASE_URL`.

## Trust, safety and scope

- A community submission is **not** an official municipal report or emergency alert.
- A submitted report is not verified until an admin changes its status after review.
- Gemini analysis provides suggestions and moderation signals only; it does not automatically verify or resolve reports.
- The map's flood-risk display is an indicative layer based on reported incidents, not a certified flood forecast or safe-route planner.
- The tanker feature is a request/dispatch queue, not live GPS tracking of a municipal fleet.
- Demo scenarios are local illustrative data. They are not inserted into the production database and must never be presented as live incidents.
- Offline submissions depend on browser storage and may be lost if the user clears site data before syncing.

## Documentation

- [Frontend setup, screens and client configuration](./frontend/README.md)
- [Backend setup, API routes, authentication and migrations](./backend/README.md)

## Built for

Selenium CodeStorm Hackathon 2026 · Karachi, Pakistan
