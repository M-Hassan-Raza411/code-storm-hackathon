# Frontend — CodeStorm 2026

A responsive, challenge-agnostic React + Vite + TypeScript foundation. The official problem statement is not assumed in advance; product-specific modules should be added only after the challenge is announced.

## Stack
- React 19 + TypeScript
- Vite 7
- Lucide icons
- Plain CSS with responsive layouts and design tokens
- Central API client in `src/lib/api.ts`

## Run locally
```bash
npm install
cp .env.example .env
npm run dev
```

## Production build
```bash
npm run build
npm run preview
```

## Project structure
```
src/
  app/       # central product configuration
  lib/       # API client and shared utilities
  styles/    # global design system and responsive styles
  App.tsx    # application shell and overview experience
  main.tsx   # React entry point
```

## Challenge adaptation
1. Update `src/app/config.ts` with the confirmed product name, navigation, and enabled feature flags.
2. Replace placeholder module screens with the workflows required by the official challenge.
3. Add feature components under `src/features/<feature-name>/`; keep each feature independent.
4. Use `src/lib/api.ts` for all backend requests. Configure `VITE_API_BASE_URL` in the frontend environment.
5. Keep secrets on the backend. Never put private API keys in `VITE_*` variables or commit real `.env` files.

## Backend contract
The frontend expects a configurable HTTP API base URL. Coordinate endpoint names and request/response types with the backend engineer before wiring live data. Avoid mock metrics being presented as real data.

## Deployment
Vercel project root: `frontend`
- Framework: Vite
- Install: `npm install`
- Build: `npm run build`
- Output: `dist`

No challenge-specific data, API credentials, or external integrations are assumed in this starter.
