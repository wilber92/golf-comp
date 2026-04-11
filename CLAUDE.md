# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # Start development server
npm run build      # Production build
npm run lint       # Run ESLint
npm run test       # Run tests once (Vitest)
npm run test:watch # Run tests in watch mode
```

## Architecture

This is a **Next.js 15 app** (App Router) for managing golf competitions — a public leaderboard and a password-protected admin panel.

### Data Layer

- **Database:** Supabase PostgreSQL with direct SQL via `@supabase/supabase-js` (no ORM)
- Schema lives in `supabase/schema.sql` — 8 tables with UUID PKs, RLS enabled (public read, anon write; auth enforced at API layer)
- `lib/supabase-server.ts` — server-side singleton (RSCs, route handlers)
- `lib/supabase-browser.ts` — client-side singleton

**Core models:** Competition → Course → Hole / Player → Round → Pairing → PairingPlayer → Score

### Auth

Simple password auth via a single `ADMIN_PASSWORD` env var. On success, `golf_admin_session` HTTP-only cookie is set for 24h. `middleware.ts` protects all `/admin/*` and `/api/admin/*` routes, exempting `/admin/login` and `/api/admin/login`.

### Routing

| Path | Type | Purpose |
|------|------|---------|
| `/` | Public RSC | Leaderboard — fetches active competition server-side |
| `/admin/login` | Public | Password entry |
| `/admin` | Protected | Dashboard |
| `/admin/competitions` | Protected | CRUD for competitions |
| `/admin/course` | Protected | Course/hole config |
| `/admin/players` | Protected | Player management |
| `/admin/rounds` | Protected | Rounds + pairings |
| `/admin/scores` | Protected | Score entry |

All admin data API routes live under `app/api/admin/**/route.ts`.

### State Management

`app/admin/competition-context.tsx` (`CompetitionProvider`) holds the selected competition in React Context. The selected competition ID is also persisted in a browser cookie via `lib/competition-cookie.ts` so it survives page navigations.

### Scoring

Pure utility functions in `lib/scoring.ts`: `front9()`, `back9()`, `roundTotal()`, `compTotal()`. Tested in `tests/lib/scoring.test.ts`.

### Styling

Tailwind CSS v4 (PostCSS). Dark emerald theme throughout — `emerald-800/700/600` on the public page, `emerald-900` in admin. Glass-morphism effects on the homepage.

## Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
ADMIN_PASSWORD=
```
