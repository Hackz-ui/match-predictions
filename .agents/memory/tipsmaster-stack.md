---
name: TipsMaster Stack
description: Key decisions, quirks, and environment info for the TipsMaster sports prediction platform
---

## Architecture
- pnpm workspace monorepo; Express 5 API at `artifacts/api-server` on port 8080; React+Vite frontend at `artifacts/tipsmaster` on port 19719 (proxied externally to port 3000)
- Vite dev server proxies `/api` → `http://localhost:8080` (added in vite.config.ts server.proxy)
- Generated API client at `lib/api-client-react`; `setAuthTokenGetter` is exported from the barrel `@workspace/api-client-react`, NOT from `@workspace/api-client-react/custom-fetch` (subpath imports not supported)

## Auth
- JWT stored in localStorage as `tipsmaster_token`; sent as `Authorization: Bearer` header
- Admin flag: only `kofigeorge663@gmail.com` gets `isAdmin=true` on register/login (hardcoded in auth route)
- Support email: multiplepredictions@gmail.com

## Payments
- Paystack inline JS (not redirect); public key via `VITE_PAYSTACK_PUBLIC_KEY` env; secret via `PAYSTACK_SECRET_KEY`
- GHS→NGN fixed rate: 40x; country param: "GH" or "NG"
- VIP access granted on payment verify success or webhook `charge.success`

## Generated API types
- `Prediction` uses `isFree` (not `isVip`), `scheduledAt` (not `matchTime`), required fields: `title` + `content`
- Cycle input type: `GameCycleInput` (not `CreateCycleInput`)
- `CategoryStat` has `revenue` and `purchases` fields (not `winRate`/`totalSales`)
- No `useGetCategory` hook — use `useListCategories()` and find by id

## Port binding quirk
- EADDRINUSE on 8080: old API server process stays alive after workflow restart failure; kill with `kill -9 <pid>` then restart workflow

## DB
- PostgreSQL via DATABASE_URL; Drizzle ORM; schema in `lib/db`; seeded with 12 categories + 1 active game cycle "Day 1 — June 13, 2026"
