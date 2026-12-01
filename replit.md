# Kaseet Academy

Arabic RTL landing page for Kaseet (كاسيت) — the first Arabic academy for voice-over, podcast production, and audiovisual training.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- **Hosting: Render** (no longer Replit). `render.yaml` is the Blueprint: one Node web service (the API server also serves the prerendered site from `artifacts/kaseet-academy/dist/public`), Postgres `kaseet-db`, health check `/api/healthz`, auto-deploy from `main`. Media lives in Cloudflare R2 (`S3_*` env); secrets are set in the Render dashboard. One-off media copy: `pnpm --filter @workspace/scripts run migrate-media-to-r2`.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

_Populate as you build — short repo map plus pointers to the source-of-truth file for DB schema, API contracts, theme files, etc._

## Architecture decisions

- **أيقونات الموقع**: النوع المعتمد لجميع الأيقونات هو مكوّنات React مبنية على متجهات SVG من مكتبة `lucide-react`. لا تُستخدم أيقونات صور أو emoji أو مكتبات أخرى.
- Icons: All icons across the site are **lucide-react** React vector-SVG components. No other icon system is used.

## Product

_Describe the high-level user-facing capabilities of this app once they exist._

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
