# Event-Driven Congestion Management System

A full-stack AI-powered traffic intelligence platform for Bengaluru Traffic Police. Officers use it to report unplanned incidents and register planned events, then receive AI-generated impact predictions and actionable traffic management recommendations.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm --filter @workspace/event-management run dev` — run the frontend (port 22374)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS v4, shadcn/ui, wouter, TanStack Query, recharts
- API: Express 5 (`artifacts/api-server`)
- DB: None — in-memory store (array of incidents, max 200, FIFO eviction)
- Validation: Zod (`zod/v4`), drizzle-zod
- API codegen: Orval (from OpenAPI spec in `lib/api-spec/openapi.yaml`)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/event-management/` — React + Vite frontend (preview path `/`)
- `artifacts/api-server/` — Express API server (preview path `/api`)
- `lib/api-spec/openapi.yaml` — Source of truth for all API contracts
- `lib/api-client-react/src/generated/api.ts` — Generated React Query hooks
- `lib/api-zod/src/generated/api.ts` — Generated Zod schemas for server validation
- `artifacts/api-server/src/lib/predictionEngine.ts` — AI prediction logic (TypeScript port of original Python model)
- `artifacts/api-server/src/lib/incidentStore.ts` — In-memory incident store with filtering and stats
- `artifacts/api-server/src/routes/` — Express route handlers (incidents, events, meta, dashboard)

## Architecture decisions

- **In-memory store**: Original Python app had no database; ported this pattern to TypeScript. Max 200 incidents, newest-first.
- **OpenAPI-first**: All API contracts defined in `openapi.yaml` → codegen produces typed hooks + Zod validators. Server and client are in sync automatically.
- **SVG dot map**: Used a custom SVG-based incident map instead of Leaflet to avoid @types/leaflet resolution issues in pnpm workspace with explicit `types` array in tsconfig.
- **Prediction engine**: Pure TypeScript port of the Python similarity-matching model with cause-based defaults, severity scoring, and recommendation lookup tables.
- **Dark-only theme**: The app is always dark (traffic control room aesthetic). No light mode toggle needed.

## Product

- **Dashboard** (`/`): Real-time stats (total/active/resolved/high-severity), Bengaluru incident dot map with hover tooltips, severity pie chart, top corridors bar chart, live activity feed with 30s auto-refresh
- **Report Incident** (`/report`): Form to log unplanned events (accidents, breakdowns, etc.) → instant AI severity + duration prediction with recommendations
- **Plan Event** (`/plan`): Register upcoming planned events (matches, rallies, festivals) → proactive recommendations, preparation timeline, affected corridors, peak impact window
- **Incident History** (`/incidents`): Full filterable/searchable incident log with type, severity, status, corridor filters; resolve and delete actions; 30s auto-refresh

## User preferences

_None recorded yet._

## Gotchas

- Do NOT add `"leaflet"` to the `types` array in `artifacts/event-management/tsconfig.json` — it fails to resolve in pnpm workspace. Use SVG-based map instead, or use `react-leaflet` in a separate component file.
- In-memory store resets on server restart. This is by design — matches original Flask app behavior.
- The `types` array in tsconfig (`["node", "vite/client"]`) restricts global type discovery. Only add types that are resolvable at the workspace root.
- Run codegen (`pnpm --filter @workspace/api-spec run codegen`) after any OpenAPI spec change before editing frontend or backend.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
