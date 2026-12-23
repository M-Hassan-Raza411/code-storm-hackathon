# Frontend

A small, adaptable React + TypeScript frontend foundation for the CodeStorm project. It deliberately contains no assumed product domain: specialize it after the hackathon challenge is announced.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Run locally

```bash
npm install
npm run dev
```

Vite prints the local development URL in the terminal.

## Available commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and create a production build |
| `npm run preview` | Preview the production build locally |

## Structure

```text
src/
├── app/          # App-level setup and configuration
├── components/   # Shared UI components
├── features/     # Challenge-specific feature modules
├── lib/          # API client and shared utilities
├── styles/       # Global styles and design tokens
├── types/        # Shared TypeScript types
├── App.tsx       # Root application view
└── main.tsx      # React entry point
```

## Adapt it to the assigned challenge

1. Update `src/app/config.ts` with the product name, description, navigation, and enabled feature keys.
2. Add each domain capability under `src/features/<feature-name>/`.
3. Keep reusable UI in `src/components/`; keep API calls and shared helpers in `src/lib/`.
4. Coordinate request and response types with the backend before integrating.
5. Keep backend-specific details out of presentation components.

## Backend integration

Set `VITE_API_BASE_URL` in a local `.env` file when the backend is available. See `.env.example`. Do not put private API keys or secrets in Vite environment variables: variables prefixed with `VITE_` are exposed to the browser.

The API client lives in `src/lib/api.ts`. Extend it when the backend contract is known; avoid scattering raw fetch calls across components.

## Principles

- Build the smallest useful interface first.
- Use clear, beginner-friendly names and predictable folder boundaries.
- Keep features independent and easy to replace.
- Include loading, empty, error, and success states in real feature screens.
- Do not add libraries until a real requirement needs them.
