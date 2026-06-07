# Noon Listing Generator

A SaaS web app for Noon marketplace sellers to generate AI-powered product listings in English and Arabic, preview them, and upload directly to Noon.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at `/api`)
- `pnpm --filter @workspace/noon-listing run dev` — run the React frontend
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required secret: `OPENAI_API_KEY` — for AI listing generation (falls back to rule-based if missing)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS + shadcn/ui
- Auth: Clerk (whitelabel via Replit Clerk integration)
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec → React Query hooks + Zod schemas)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/noon-listing/` — React+Vite frontend (all pages, components)
- `artifacts/api-server/` — Express API server
- `artifacts/api-server/src/routes/` — API route handlers (users, products, listings, noonStores, dashboard, admin)
- `lib/db/src/schema/` — Drizzle ORM schema (users, products, noonStores)
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for all API contracts)
- `lib/api-client-react/` — generated React Query hooks
- `lib/api-zod/` — generated Zod schemas

## Architecture decisions

- Contract-first API: OpenAPI spec → Orval codegen → typed React Query hooks + Zod server validation
- AI fallback: if `OPENAI_API_KEY` is missing, listings.ts generates rule-based bilingual listings instead of failing
- Noon upload is simulated (real Noon Seller API integration to be added when credentials available)
- Daily usage quotas reset per-user at midnight (tracked in DB, reset on first request of new day)
- Admin role: set `role = 'admin'` in the `users` table directly for now

## Product

- **Landing page**: marketing page with pricing tiers (Free/Starter/Pro)
- **Dashboard**: usage stats, recent uploads, plan limits
- **Products**: create/list/edit/delete product listings
- **AI Generation**: bilingual EN+AR listing generation with SEO scoring
- **Preview**: side-by-side EN/AR preview before uploading to Noon
- **History**: upload history with Noon product IDs
- **Settings**: Noon store API key connection + plan management
- **Admin**: user management + platform stats (admin role required)

## Subscription Plans

| Plan    | Generations/day | Uploads/day |
|---------|-----------------|-------------|
| Free    | 3               | 3           |
| Starter | 50              | 20          |
| Pro     | 999             | 999         |

## Gotchas

- After editing any `lib/*` schema or DB file, run `pnpm run typecheck:libs` before leaf package typechecks
- After adding DB tables, run `pnpm --filter @workspace/db run push`
- Mutation hooks expect `{ id: number }` object, not bare `number` (e.g. `deleteProduct.mutate({ id })`)
- Route order in App.tsx matters: `/products/new` and `/products/:id/edit` must come before `/products/:id`

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._
