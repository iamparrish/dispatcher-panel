# Dispatcher Panel

A mobile-first, bilingual (English / Hindi) emergency response web platform for road crash victims across **India** (initially seeded in detail for **Raipur, Bhilai, Durg**, and highways **NH-53 / NH-30**, plus **126 verified official Indian AIIMS, Government & major private/trust hospitals** alongside **20 prototype `SAMPLE` hospitals**, **10 ambulances**, **36 emergency contacts**, and **30 medicines/first-aid supplies**).

> **Important Prototype Notice:** This is a college major project prototype. Prototype `SAMPLE` records use non-dialable placeholder numbers and are hidden from public search by default. In any real emergency in India, call **112** immediately.

---

## Tech Stack

- **Frontend:** React 19, Vite 6, TypeScript, Tailwind CSS v4, React Router v7, TanStack Query v5, Leaflet + OpenStreetMap, PWA (`vite-plugin-pwa`)
- **Backend:** Node.js, Express, TypeScript, Zod, Socket.IO, `@google/genai` (server-side Gemini API with mandatory 5-second timeout fallback)
- **Database:** PostgreSQL + Prisma ORM (plus built-in `embedded-postgres` runner for zero-install local runs)

---

## Quick Start (Beginner-Friendly)

### Option A: GitHub Pages (Static Public Website)

This repository includes root `index.html`, `404.html`, `.nojekyll`, compiled static assets, and `.github/workflows/deploy-pages.yml` so GitHub Pages serves **`index.html`** (never `README.md`) both with **Deploy from branch (`main` / root)** and **GitHub Actions**:
- Static hosted pages seamlessly read the exported public snapshot in `static-api/*.json` when no Express backend is present.

### Option B: Full-Stack Local Development Without Docker

1. **Install dependencies:**
   ```bash
   npm run install:all
   ```
2. **Copy environment files:**
   - Copy `.env.example` to `backend/.env` and optionally add `GEMINI_API_KEY`.
3. **Start local PostgreSQL** (keep terminal 1 open):
   ```bash
   npm run dev:db
   ```
4. **Run migrations & seed data:**
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
5. **Start Backend (port 4000) & Frontend (port 5173):**
   ```bash
   npm run dev
   ```
6. Open **http://localhost:5173** in your browser.

---

## Public Application Routes

- `/` — Pan-India 112 Hero, SOS Helper, Area/City/PIN Search, Quick Links, Essential Helplines, Nearest Hospitals
- `/search` — Interactive Map & Filterable Hospital/Ambulance Search (Distance, Trauma Level, ICU, Blood Bank, Schemes)
- `/hospitals/:id` & `/ambulances/:id` — Verified Source Badges, Facilities, Contacts, Directions & Report Wrong Info
- `/contacts` — Offline-capable Searchable India Emergency Contacts Directory (112 pinned first)
- `/first-aid` — Offline-capable 11 Illustrated Road Crash First-Aid Protocols
- `/medicines` — Emergency Medicines & Supplies Guide + Grounded Q&A
- `/request-help` — Prototype Demo Help Form
- `/about` — Data Sources, Verification, AI Safety & Good Samaritan Protection Info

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
├── .github/workflows/         # GitHub Pages automated deployment workflow
├── index.html & assets/       # Prebuilt GitHub Pages root bundle (takes precedence over README.md)
├── backend/
│   ├── prisma/                # PostgreSQL schema, migrations & pan-India verified seed (126 hospitals)
│   ├── scripts/local-pg.ts    # Zero-install embedded PostgreSQL runner
│   └── src/                   # Express REST API, Gemini (@google/genai), Haversine & ranking utils
├── frontend/
│   ├── public/                # Dispatcher Panel logo, PWA icons & static-api JSON fallback
│   └── src/                   # React UI pages, Leaflet map, offline snapshot cache & contexts
└── docker-compose.yml         # PostgreSQL 17 + Backend + Frontend containers
```
