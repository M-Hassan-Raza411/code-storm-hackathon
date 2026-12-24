# AAB frontend

The AAB citizen and admin web application. Built with React 19, TypeScript, Vite, React Leaflet and Supabase Auth.

- Production: https://codestorm-frontend.vercel.app/
- Admin: https://codestorm-frontend.vercel.app/admin
- Backend API: https://codestorm-backend.vercel.app/api

## Requirements

- Node.js 22 or newer
- npm
- A Supabase project configured for AAB
- The AAB backend running locally or deployed

## Local development

```bash
npm install
cp .env.example .env
npm run dev
```

Vite serves the app at `http://localhost:5173` by default.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Backend origin, for example `http://localhost:3000` or `https://codestorm-backend.vercel.app`. Do not append `/api`; the API client adds it. |
| `VITE_SUPABASE_URL` | Supabase project URL. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable/anon key used by the browser under RLS. |

Copy `.env.example` and replace the placeholders. Never put `SUPABASE_SECRET_KEY`, a service-role key, or `GEMINI_API_KEY` in a `VITE_*` variable. Vite variables are included in the browser build.

## Main screens

- **Overview:** citizen landing dashboard and entry points into the product.
- **Community:** report feed, area filters, sorting, support actions and report discussions.
- **Report issue:** a dedicated, focused report workflow. The compact map is used only to pin a location; the form collects the issue details and optional evidence.
- **Live map:** community incidents, status filters, location search and indicative reported-risk zones.
- **Weather:** current Karachi conditions and hourly forecast context.
- **Tankers:** neighbourhood request and group-order queue.
- **FAQ / About:** product guidance and scope.
- **Admin (`/admin`):** protected moderation and tanker operations interface.

## Reporting workflow

1. Browsing is public. Creating a report requires a signed-in citizen account.
2. The report form requires an issue type, neighbourhood/landmark, a description of at least 10 characters and a map or GPS location.
3. A JPEG, PNG or WebP photo is optional; the client enforces an 8 MiB maximum.
4. If connectivity is unavailable, the report payload is queued in IndexedDB and retried when the browser is online and the user is authenticated.
5. Successful submissions are shown as submitted/pending review. The UI must not label a new report verified.

The offline queue is browser-local. Clearing site data or exhausting browser storage can remove unsynced reports.

## Authentication

The client uses Supabase Auth email/password sessions and forwards the access token to the backend API. Signup is restricted by the backend/database policy to approved Gmail and Microsoft consumer email domains. Admin authorization is enforced by the backend, not by hiding a frontend route. The server's `ADMIN_EMAILS` allowlist is the source of admin access.

## Build and preview

```bash
npm run build
npm run preview
```

The build runs TypeScript project checks followed by Vite. Vercel's project root is `frontend`; the generated output directory is `dist`.

## Project structure

```text
src/
├── components/    # Screens and feature components
├── lib/           # API client, Supabase client and local demo scenarios
├── styles/        # Design system and page styles
├── App.tsx        # Citizen navigation and route-level composition
└── main.tsx       # React entry point and global styles
public/            # PWA manifest, icons and service worker
```

## Data and trust rules

- Demo scenarios are local-only examples used when the API has no reports. They are labelled as demo and excluded from live counts and production writes.
- AI classification, urgency and moderation flags are advisory. Admins make verification decisions.
- The map's reported flood-risk areas are not a certified flood model or route-safety service.
- Tanker queue ETAs and assignment details are operator-provided, not live fleet telemetry.

See the [backend README](../backend/README.md) for API contracts, server configuration and migrations.
