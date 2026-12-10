<div align="center">

<img src="./public/brand/jiwar-logo.svg" alt="JIWAR (جِوار) Logo" width="280" />

# JIWAR (جِوار)

**Smart Neighborhood Group Buying — Legally Verified Collective Purchasing with Real-Time Wholesale Pricing**

**Live Demo:** [jiwaro.com](https://jiwaro.com)

[![Live Demo](https://img.shields.io/badge/Live_Demo-jiwaro.com-1B4D3E?style=flat-square&logo=firebase)](https://jiwaro.com)
[![Next.js 15](https://img.shields.io/badge/Next.js_15-App_Router-16241E?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict_Mode-1B4D3E?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4_RTL-C85A28?style=flat-square&logo=tailwindcss)](https://tailwindcss.com/)
[![Prisma + Neon](https://img.shields.io/badge/PostgreSQL-Prisma_%2B_Neon-166534?style=flat-square&logo=postgresql)](https://neon.tech/)
[![Firebase Auth](https://img.shields.io/badge/Auth-Firebase_%2B_Argon2id-B7791F?style=flat-square&logo=firebase)](https://firebase.google.com/docs/auth)

</div>

---

## 1. Problem & Solution

### The Real-World Problem
Households across residential neighborhoods and university students in Syria face steep retail markups on essential goods (**solar batteries and equipment, heating fuel, pantry staples, and university supplies**), while wholesale bulk pricing remains out of reach for a single family. Existing informal group-buying attempts on WhatsApp and Facebook groups are fragmented and chaotic — lacking **legal supplier verification, transparent pricing tiers, committed reservations, and safeguards against splitting neighbors within the same district**.

### The JIWAR Solution
`JIWAR` transforms the socially rooted Levantine **"Jam'iyyah"** (community pool) tradition and modern collective commerce into a verified, neighborhood-scoped digital platform:
1. **Legally Licensed Suppliers Only (`Verified Supplier KYC`):** Suppliers register their business and upload official legal credentials (commercial registry, operating license, and tax ID). None of their offerings are listed publicly until reviewed and approved by platform administrators (`ADMIN`).
2. **Real-Time Price Drops for Everyone (`Dynamic Wholesale Tiers`):** Neighbors open or join a pool backed by an approved supplier's catalog item. Every time a new neighbor joins, **the unit price drops automatically and in real time for all participants** across transparent wholesale tiers.
3. **Anti-Fragmentation Guard (`Same-Neighborhood Active Pool Guard`):** Before opening a new pool, the system checks in real time whether an active, joinable pool for the same offering or category already exists in the **exact same city and neighborhood**, guiding the resident to join their neighbors rather than splitting local buying power across competing pools.
4. **Authenticated Reservations (`Mandatory Auth + Firebase Google/Email`):** Browsing is open to everyone, while creating or joining a pool requires signing in with an authenticated account (via Email/Password or **Google** through Firebase Auth), preserving user intent and redirecting seamlessly back to complete the action (`/login?redirect=...`).
5. **Completed Pool & Delivery Tracking (`Delivery & Pickup Tracking`):** Once capacity is reached, the pool locks automatically at the lowest achieved wholesale tier and surfaces in **My Orders & Delivery (`/my-orders`)** and **Delivery & Code Tracking (`/track`)** with a 4-stage status timeline (`Pooling → Pool Locked → Out for Delivery → Delivered`) and a unique pickup code (`JW-XXXX`).

---

## 2. Signature UX Hook

- **`Live Price-Drop Ring`:** An interactive radial gauge displaying claimed units and wholesale pricing tiers (`1–3`, `4–7`, `8–10`) rendered with tabular numerals (`tabular-nums`) and our brand typefaces (`Alexandria` and `Montserrat ExtraBold`). It calculates in real time how joining lowers the per-unit price and increases cumulative neighborhood savings, culminating in a **Stamped Neighborhood Pickup Pass (`JW-XXXX`)**.

---

## 3. System Architecture

```mermaid
flowchart TD
    Guest["Guest Visitor (Guest)"]
    Resident["Registered Neighbor (USER)"]
    Supplier["Verified Supplier (SUPPLIER)"]
    Admin["JIWAR Admin (ADMIN)"]

    subgraph FirebaseHost["Firebase App Hosting (Cloud Run · Next.js 15 App Router)"]
        PublicUI["Public Views: / · /pools · /pools/[slug] · /suppliers · /track"]
        UserUI["User Portal: /login · /account · /create · /my-orders"]
        SupplierPortal["Supplier Portal: /suppliers/register · /supplier"]
        AdminPortal["Admin Control Panel: /admin"]

        DupGuard["Same-Neighborhood Guard (normalizeArabicLocation + Active Pool Check)"]
        TierEngine["Atomic Tier Engine (calculatePoolPricing + Prisma $transaction)"]
        AuthGuard["Auth & RBAC Guard (Firebase Admin verifyIdToken + Argon2id + HttpOnly Cookie)"]
    end

    FBAuth["Firebase Auth (Google + Email/Password)"]
    DB[("Neon PostgreSQL (Prisma ORM)")]

    Guest -->|"Browse active & locked neighborhood pools"| PublicUI
    Resident -->|"Sign in / Sign up"| FBAuth
    FBAuth -->|"ID Token"| AuthGuard
    Resident -->|"Open pool / Atomic join / Track delivery"| UserUI
    UserUI --> AuthGuard
    UserUI --> DupGuard
    UserUI --> TierEngine
    Supplier -->|"KYC onboarding + Manage offerings & confirm pickup codes"| SupplierPortal
    Admin -->|"Verify suppliers + Full platform management"| AdminPortal
    SupplierPortal --> AuthGuard
    AdminPortal --> AuthGuard
    DupGuard --> DB
    TierEngine --> DB
    AuthGuard --> DB
```

---

## 4. RBAC & Ownership Matrix

| Resource / Action | `Guest` | `USER` (Registered) | `SUPPLIER (PENDING)` | `SUPPLIER (APPROVED)` | `ADMIN` |
| --- | --- | --- | --- | --- | --- |
| Browse pools, verified suppliers, and locked pools (`/`, `/suppliers`, `/track`) | `All` (phone numbers masked) | `All` | `All` | `All` | `All` |
| Open a neighborhood pool (`/create` · `POST /api/pools`) | `None` (redirects to `/login`) | `Create` (subject to same-neighborhood check) | `Create` | `Create` | `All` |
| Join a pool and issue pickup code (`POST /api/pools/[slug]/join`) | `None` (redirects to `/login`) | `Create` | `Create` | `Create` | `All` |
| My Orders & awaiting-delivery pools (`/my-orders` · `/api/my-orders`) | `None` | `Own Only` | `Own Only` | `Own Only` | `Own Only` |
| Manage personal account & password (`/account` · `/api/account*`) | `None` | `Own Only` | `Own Only` | `Own Only` | `Own Only` |
| Track booking by pickup code (`/track?code=JW-XXXX`) | `Own Only` (by code only) | `Own Only` | `Own Only` | `Own Only` | `All` |
| Register as supplier & upload KYC documents (`/suppliers/register`) | `Create` | `Create` | `Own Only` | `Own Only` | `All` |
| Add & update wholesale services and tiers (`/supplier`) | `None` | `None` | `None` (locked until verified) | `Own Only` | `All` |
| Update shipping status & confirm pickup codes (`JW-XXXX`) | `None` | `None` | `None` | `Own Only` | `All` |
| Full CRUD over pools, tiers, and suppliers (`/admin`) | `None` | `None` | `None` | `None` | `All` |

---

## 5. Key API Endpoints

| Endpoint | Method | Access | Description |
| --- | --- | --- | --- |
| `/api/health` · `/api/ready` | `GET` | Public | Server liveness check and `Neon PostgreSQL` readiness probe |
| `/api/auth/firebase` | `POST` | Public | Verify `Firebase ID Token` (Google / Email) and link identity via `(provider, externalSubject)` |
| `/api/auth/register` · `/api/auth/login` | `POST` | Public | Register a user account or sign in with email and password (`Argon2id`) |
| `/api/auth/me` · `/api/auth/logout` | `GET` / `POST` | Authenticated | Read current session or sign out and clear session cookie |
| `/api/account` · `/api/account/password` | `GET` / `PATCH` | Authenticated | View and update account details (name and phone) and change password |
| `/api/pools` | `GET` / `POST` | Public / Authenticated | List pools (`OPEN`, `LOCKED`, `SHIPPING`, `DELIVERED`) and create a new neighborhood pool (protected) |
| `/api/pools/check-duplicate` | `GET` | Public | Check for an existing open pool in the same city and neighborhood |
| `/api/pools/[slug]` · `/api/pools/[slug]/join` | `GET` / `POST` | Public / Authenticated | Fetch pool details and atomically join a pool while issuing a `JW-XXXX` pickup code (protected) |
| `/api/my-orders` | `GET` | Authenticated | Retrieve user participations, locked pools awaiting delivery, and user-created pools |
| `/api/track/[code]` | `GET` | Public | Track reservation status and delivery timeline via `JW-XXXX` pickup code |
| `/api/supplier/*` | `GET/POST/PATCH` | `SUPPLIER` | Manage KYC documents, wholesale catalog offerings, shipping status, and pickup confirmations |
| `/api/admin/*` | `GET/POST/PATCH/DELETE` | `ADMIN` | Review supplier KYC submissions and manage pools, pricing tiers, and participants |

---

## 6. Team Split & Documentation

| Member | Branch | Detailed Workstream Guide | Exclusive Ownership Scope |
| --- | --- | --- | --- |
| **1. `Frontend Specialist`** | `feat/frontend-ui` | [`docs/team/person-1-frontend.md`](./docs/team/person-1-frontend.md) | Public `RTL` UI, Brand Identity v1.0, `Live Price-Drop Ring`, `/suppliers`, `/create`, `/track`. |
| **2. `Backend & Core Engine`** | `feat/backend-core` | [`docs/team/person-2-backend.md`](./docs/team/person-2-backend.md) | `Prisma Schema & Seed`, tier pricing engine, same-neighborhood guard, atomic join transaction, and `Vitest` suite. |
| **3. `Supplier & Admin Portals`** | `feat/portals-admin` | [`docs/team/person-3-portals-admin.md`](./docs/team/person-3-portals-admin.md) | `Argon2id` + `Firebase Auth` sessions, supplier onboarding & KYC, `/supplier` portal, and `/admin` dashboard. |

### Repository Design & Specification References
- **Visual Identity & Color System:** [`DESIGN.md`](./DESIGN.md)
- **Full Engineering Specification:** [`docs/spec.md`](./docs/spec.md)
- **Sequential Implementation Plan:** [`docs/plan.md`](./docs/plan.md)
- **Engineering Constitution & Strict TypeScript Rules:** [`CLAUDE.md`](./CLAUDE.md)
- **Engineering Review Log of AI Outputs:** [`docs/ai-decisions.md`](./docs/ai-decisions.md)

---

## 7. Local Setup & Deployment

### Local Setup
1. Clone the repository and install dependencies:
   ```bash
   git clone [https://github.com/Basel-brg/Jiwar.git](https://github.com/Basel-brg/Jiwar.git)
   cd Jiwar
   npm install
   ```
2. Configure environment variables (copy `.env.example` to `.env` locally — never commit `.env`):
   ```bash
   cp .env.example .env
   ```
   | Variable | Description |
   | --- | --- |
   | `DATABASE_URL` | Pooled `Neon PostgreSQL` connection string (`Pooled`) |
   | `DATABASE_URL_UNPOOLED` | Direct `Neon` connection string for schema migrations (`Migrations`) |
   | `AUTH_SECRET` | Secret key (at least `32` characters) used to sign `HttpOnly` session cookies |
   | `ADMIN_SEED_EMAIL` | Initial platform admin email created when running the database `seed` |
   | `ADMIN_SEED_PASSWORD` | Initial platform admin password created when running the database `seed` |
   | `SUPPLIER_SEED_PASSWORD` | Shared password assigned to demo supplier accounts during database `seed` |
   | `NEXT_PUBLIC_APP_URL` | Base application URL without a trailing `/` |
   | `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase public web application API key |
   | `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase authentication domain (`<project>.firebaseapp.com`) |
   | `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase project identifier (`jiwar-sy-2026`) |
   | `NEXT_PUBLIC_FIREBASE_APP_ID` | Firebase web application ID |

3. Run migrations, seed the database, and start the dev server and test suite:
   ```bash
   npx prisma migrate deploy
   npm run db:seed
   npm run dev
   npm run typecheck
   npm test
   npm run build
   ```

### Production Deployment (`Firebase App Hosting + Neon`)
The project is deployed and live on the official domain **[https://jiwaro.com](https://jiwaro.com)** via [`apphosting.yaml`](./apphosting.yaml) and [`firebase.json`](./firebase.json) targeting Firebase project `jiwar-sy-2026` (region `europe-west4`), backed by **Neon PostgreSQL** (seeded with 10 active pools, verified suppliers, and real images in `public/images/pools/`) with `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, and `AUTH_SECRET` stored in **Cloud Secret Manager**:
```bash
npx -y firebase-tools@latest deploy --only apphosting --project jiwar-sy-2026
```