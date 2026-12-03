# CLAUDE.md — Engineering & Team Constitution for جِوار (Jiwar)

All human developers and AI coding agents working in this repository MUST follow these rules unconditionally.

## 1. Core Product & Domain Rules
1. **Verified Suppliers Only (`/create` & `POST /api/pools`):** Neighbors can ONLY open a neighborhood pool by selecting an `APPROVED` supplier's active `SupplierService`. Unverified (`PENDING` / `REJECTED` / `SUSPENDED`) suppliers are never selectable or publicly listed.
2. **Same-Neighborhood Active Pool Guard:** Before creating a pool (live in `/create` via `GET /api/pools/check-duplicate` AND enforced server-side in `POST /api/pools`), check if an `OPEN` pool with available capacity (`claimedUnits < maxUnits` and `expiresAt > now`) already exists in the **exact same normalized `city` + `neighborhood`** for the same service or category. If found, block duplicate fragmentation (`409 Conflict` unless explicitly confirmed for a distinct offering) and guide the neighbor directly to join the active neighborhood pool.
3. **Server-Side Truth & Atomic Concurrency:** Never trust client-supplied prices, tiers, roles, or `supplierId`. Compute active wholesale tier pricing in integer `cents` on the server, and execute `POST /api/pools/[slug]/join` inside an interactive `prisma.$transaction` verifying `status === "OPEN"`, `expiresAt > now`, and `claimedUnits + units <= maxUnits` (auto-transitioning to `LOCKED` + `PoolStatusLog` when full).
4. **Real Auth & BOLA Protection:**
   - Never add a fake on-screen dev Role Switcher.
   - Hash passwords with `Argon2id`; store signed session tokens in `HttpOnly + SameSite=Lax` cookies.
   - `SUPPLIER` routes enforce `status === "APPROVED"` for catalog mutations and strict `Own Only` ownership (`where: { id, supplierId: session.supplierId }`) when updating shipping status or confirming `pickupCode`s.
   - `ADMIN` routes allow full platform CRUD across suppliers (KYC document approval/rejection), pools, price tiers, neighborhoods, deadlines, participations, and status logs.

## 2. TypeScript, Validation & Frontend Craft
- **Strict TypeScript:** `"strict": true`, `"noUnusedLocals": true`. **NEVER** use `any`, unchecked `as Type`, or non-null assertions (`!`).
- **Zod `.strict()` Everywhere:** Validate every `POST`, `PATCH`, and query payload with `zod` (`.trim()` + `.strict()`) and consume `parsed.data` ONLY.
- **Arabic RTL & Craft (`DESIGN.md`):** `<html lang="ar" dir="rtl">`, `Alexandria` + `Montserrat ExtraBold`, `tabular-nums` on all prices/counters/codes, logical CSS (`ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start`), curated real `unsplash_cli` assets, and all 4 mandatory UI states (`Loading`, `Error + Retry`, `Empty`, `Success`).
- **Impact Check:** Before changing any shared schema, contract, or type, list all impacted routes/components in one line and update them atomically.

## 3. Strict 3-Person Disjoint File Ownership
Never modify files outside your assigned slice without coordinating via shared contracts in `src/types/contracts.ts`:
- **Person 1 (`feat/frontend-ui`):** Public UI & interactive components (`src/components/*`, `src/modules/pools/ui/*`, `src/modules/participation/ui/*`, `src/app/page.tsx`, `src/app/pools/[slug]/*`, `src/app/suppliers/page.tsx`, `src/app/create/*`, `src/app/track/*`).
- **Person 2 (`feat/backend-core`):** Database, pricing/neighborhood engine, & public APIs (`prisma/*`, `src/lib/*`, `src/modules/pools/server/*`, `src/modules/participation/server/*`, `src/app/api/pools/*`, `src/app/api/suppliers/*`, `src/app/api/track/*`, `src/app/api/health/*`, `src/app/api/ready/*`, `tests/*`).
- **Person 3 (`feat/portals-admin`):** Supplier KYC registration & portal + Full Admin dashboard + Docs (`src/modules/supplier/*`, `src/modules/admin/*`, `src/app/suppliers/register/*`, `src/app/supplier/*`, `src/app/admin/*`, `src/app/api/auth/*`, `src/app/api/supplier/*`, `src/app/api/admin/*`, `README.md`, `docs/ai-decisions.md`).
