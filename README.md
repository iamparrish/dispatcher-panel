# Dispatcher Panel

A mobile-first, bilingual (English / Hindi) emergency response web platform for road crash victims across **India** (initially seeded in detail for **Raipur, Bhilai, Durg**, and highways **NH-53 / NH-30**, plus **106 verified official Indian AIIMS, Government & major private/trust hospitals** alongside **20 prototype `SAMPLE` hospitals**, **10 ambulances**, **36 emergency contacts**, and **30 medicines/first-aid supplies**).

> **Important Prototype Notice:** This is a college major project prototype. Prototype `SAMPLE` records use non-dialable placeholder numbers and are hidden from public search by default. In any real emergency in India, call **112** immediately.

---

## Tech Stack

- **Frontend:** React 19, Vite 6, TypeScript, Tailwind CSS v4, React Router v7, TanStack Query v5, Leaflet + OpenStreetMap, Recharts, PWA (`vite-plugin-pwa`), `socket.io-client`
- **Backend:** Node.js, Express, TypeScript, Zod, Socket.IO, `@google/genai` (server-side Gemini API with mandatory 5-second timeout fallback)
- **Database:** PostgreSQL + Prisma ORM (plus built-in `embedded-postgres` runner for zero-install local runs)

---

## Quick Start (Beginner-Friendly)

### Option A: Using Docker

1. Copy `.env.example` to `.env` (optional: add `GEMINI_API_KEY` from Google AI Studio; keep `GEMINI_MODEL=gemini-3.8-flash` or current Flash model):
   ```bash
   cp .env.example .env
   ```
2. Start PostgreSQL, Backend API, and Frontend:
   ```bash
   docker compose up --build
   ```
3. Open **http://localhost:5173** in your browser.

---

### Option B: Local Development Without Docker (Built-in Local PostgreSQL)

If you do not have Docker or PostgreSQL installed, this project includes an embedded PostgreSQL 17 runner (`embedded-postgres`).

1. **Install dependencies:**
   ```bash
   npm run install:all
   ```
2. **Copy environment files:**
   - Copy `.env.example` to `backend/.env` and set `GEMINI_API_KEY` if testing live Gemini responses (without a key, the backend uses deterministic safe search, handover drafting, and medicine fallbacks).
3. **Start local PostgreSQL** (keep this terminal open):
   ```bash
   npm run dev:db
   ```
4. **In a second terminal, run database migrations and seed data:**
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
5. **Start both Backend (port 4000) and Frontend (port 5173):**
   ```bash
   npm run dev
   ```
6. Open **http://localhost:5173** in your browser.

---

## Application Routes & Demo User Accounts (Testing Only)

Public pages (`/`, `/search`, `/contacts`, `/first-aid`, `/medicines`, `/about`, `/request-help`, `/track`) work without login.
Contacts (`/contacts`) and First Aid (`/first-aid`) also work offline after one successful visit and display when they were last updated.

Staff & Provider portals (`/dispatcher`, `/provider`, `/login`) require role-authenticated login:

| Portal URL | Role | Email | Password |
|------------|------|-------|----------|
| `/dispatcher` | Dispatcher | `dispatcher@dispatcher-demo.invalid` | `DispatchDemo@2026` |
| `/provider` | Hospital Staff | `hospital@dispatcher-demo.invalid` | `HospitalDemo@2026` |
| `/provider` | Ambulance Provider | `ambulance@dispatcher-demo.invalid` | `AmbulanceDemo@2026` |

---

## Running Tests & Builds

```bash
npm --prefix backend test
npm --prefix frontend test
npm run build
```

---

## Folder Structure

```text
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma      # PostgreSQL schema
│   │   ├── migrations/        # Prisma SQL migrations
│   │   └── seed.ts            # 126 hospitals (106 verified + 20 SAMPLE), 10 ambulances, 36 contacts, 30 medicines
│   ├── scripts/local-pg.ts    # Zero-install local PostgreSQL runner
│   └── src/
│       ├── config/env.ts      # Zod-validated environment configuration
│       ├── lib/               # Prisma client & PII-redacting logger
│       ├── middleware/        # Auth, rate limiting, error handling
│       ├── routes/            # Public, search, dispatch & provider Express REST endpoints
│       ├── services/          # Gemini (@google/genai), Pan-India location geocoder, first-aid dataset
│       └── utils/             # Haversine straight-line distance, ranking formulas, official source trust audit
├── frontend/
│   ├── public/                # Dispatcher Panel logo & PWA icons
│   └── src/
│       ├── components/        # Layout, EmergencyMap, StatusBadge, HeartbeatLine, RoleSignInBox, StateViews
│       ├── context/           # Auth, Theme (light/dark + reduced motion), Language (EN/HI)
│       ├── lib/               # Fetch wrapper & offline snapshot cache
│       └── pages/             # Public pages + DispatcherPanelPage & ProviderDashboardPage
└── docker-compose.yml         # PostgreSQL 17 + Backend + Frontend containers
```
