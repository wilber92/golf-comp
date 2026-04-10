# Golf Comp App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a mobile-friendly web app where 16 golfers view pairings and a stableford leaderboard, and the host manages everything via a password-protected admin.

**Architecture:** Next.js App Router serves public pages (SSR) and admin pages (client-side behind a cookie session). Supabase Postgres stores all data. Tailwind CSS for styling. API routes handle admin mutations and auth.

**Tech Stack:** Next.js 14+ (App Router), Tailwind CSS, Supabase JS client (`@supabase/supabase-js`), Vitest for testing, Vercel for deployment.

---

## File Structure

```
/app
  layout.tsx                    — root layout with Tailwind, font, metadata
  page.tsx                      — public homepage: pairings + leaderboard
  globals.css                   — Tailwind directives
  /admin
    layout.tsx                  — admin layout with auth check + nav
    page.tsx                    — admin dashboard
    /login
      page.tsx                  — login form
    /course
      page.tsx                  — manage course + holes
    /players
      page.tsx                  — manage players
    /rounds
      page.tsx                  — manage rounds + pairings
    /scores
      page.tsx                  — enter scores per round/player
/app/api
  /admin
    /login/route.ts             — POST: check password, set cookie
    /logout/route.ts            — POST: clear cookie
    /course/route.ts            — GET/POST: course CRUD
    /holes/route.ts             — GET/POST/PUT: holes CRUD
    /players/route.ts           — GET/POST/PUT/DELETE: players CRUD
    /rounds/route.ts            — GET/POST/PUT/DELETE: rounds CRUD
    /pairings/route.ts          — GET/POST/PUT/DELETE: pairings + pairing_players
    /scores/route.ts            — GET/POST/PUT: scores CRUD
/lib
  supabase-server.ts            — Supabase client for server-side (API routes)
  supabase-browser.ts           — Supabase client for client-side
  auth.ts                       — password check + cookie helpers
  scoring.ts                    — front9/back9/total/comp-total calculations
  types.ts                      — TypeScript types matching DB schema
/tests
  lib/
    scoring.test.ts             — scoring calculation tests
    auth.test.ts                — auth helper tests
  api/
    login.test.ts               — login API route tests
    players.test.ts             — players API route tests
    scores.test.ts              — scores API route tests
/supabase
  schema.sql                    — full database schema for Supabase SQL editor
```

---

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`, `tsconfig.json`, `tailwind.config.ts`, `postcss.config.mjs`, `next.config.ts`, `app/layout.tsx`, `app/globals.css`, `app/page.tsx`, `.env.local.example`, `.gitignore`

- [ ] **Step 1: Initialize Next.js project**

Run:
```bash
cd C:/Users/will/Desktop/Will/Projects/GolfApp
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir=false --import-alias="@/*" --use-npm --yes
```

Expected: Project scaffolded with App Router, Tailwind, TypeScript.

- [ ] **Step 2: Install dependencies**

Run:
```bash
npm install @supabase/supabase-js
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
```

- [ ] **Step 3: Configure Vitest**

Create `vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: [],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});
```

Add to `package.json` scripts:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 4: Create environment variable example**

Create `.env.local.example`:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
ADMIN_PASSWORD=your-admin-password
```

Add `.env.local` to `.gitignore` (should already be there from create-next-app, but verify).

- [ ] **Step 5: Verify it runs**

Run:
```bash
npm run dev
```

Expected: Dev server starts on http://localhost:3000, default Next.js page loads.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: scaffold Next.js project with Tailwind, Supabase, Vitest"
```

---

### Task 2: Database Schema

**Files:**
- Create: `supabase/schema.sql`

- [ ] **Step 1: Write the full SQL schema**

Create `supabase/schema.sql`:

```sql
-- Course
create table course (
  id uuid primary key default gen_random_uuid(),
  name text not null default ''
);

-- Holes
create table holes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references course(id) on delete cascade,
  hole_number int not null check (hole_number between 1 and 18),
  par int not null default 4,
  stroke_index int not null default 1,
  yardage int,
  unique (course_id, hole_number)
);

-- Players
create table players (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  handicap numeric not null default 0
);

-- Rounds
create table rounds (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  format text not null default 'singles_stableford',
  "order" int not null default 0
);

-- Pairings
create table pairings (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references rounds(id) on delete cascade,
  group_number int not null,
  tee_time text
);

-- Pairing players
create table pairing_players (
  id uuid primary key default gen_random_uuid(),
  pairing_id uuid not null references pairings(id) on delete cascade,
  player_id uuid not null references players(id) on delete cascade
);

-- Scores
create table scores (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references rounds(id) on delete cascade,
  player_id uuid not null references players(id) on delete cascade,
  hole_number int not null check (hole_number between 1 and 18),
  stableford_points int not null default 0,
  unique (round_id, player_id, hole_number)
);

-- Enable Row Level Security but allow all reads (public) and all writes (via service key or anon with permissive policy)
alter table course enable row level security;
alter table holes enable row level security;
alter table players enable row level security;
alter table rounds enable row level security;
alter table pairings enable row level security;
alter table pairing_players enable row level security;
alter table scores enable row level security;

-- Public read access for all tables
create policy "Public read" on course for select using (true);
create policy "Public read" on holes for select using (true);
create policy "Public read" on players for select using (true);
create policy "Public read" on rounds for select using (true);
create policy "Public read" on pairings for select using (true);
create policy "Public read" on pairing_players for select using (true);
create policy "Public read" on scores for select using (true);

-- Anon write access (admin auth handled at API layer, not DB layer)
create policy "Anon insert" on course for insert with check (true);
create policy "Anon update" on course for update using (true);
create policy "Anon insert" on holes for insert with check (true);
create policy "Anon update" on holes for update using (true);
create policy "Anon delete" on holes for delete using (true);
create policy "Anon insert" on players for insert with check (true);
create policy "Anon update" on players for update using (true);
create policy "Anon delete" on players for delete using (true);
create policy "Anon insert" on rounds for insert with check (true);
create policy "Anon update" on rounds for update using (true);
create policy "Anon delete" on rounds for delete using (true);
create policy "Anon insert" on pairings for insert with check (true);
create policy "Anon update" on pairings for update using (true);
create policy "Anon delete" on pairings for delete using (true);
create policy "Anon insert" on pairing_players for insert with check (true);
create policy "Anon update" on pairing_players for update using (true);
create policy "Anon delete" on pairing_players for delete using (true);
create policy "Anon insert" on scores for insert with check (true);
create policy "Anon update" on scores for update using (true);
create policy "Anon delete" on scores for delete using (true);

-- Seed a single course row
insert into course (name) values ('');
```

- [ ] **Step 2: Run the schema in Supabase**

Go to your Supabase project dashboard → SQL Editor → paste and run `supabase/schema.sql`.

(This is a manual step — the schema is not run programmatically.)

- [ ] **Step 3: Commit**

```bash
git add supabase/schema.sql
git commit -m "feat: add database schema for golf comp"
```

---

### Task 3: Supabase Clients & TypeScript Types

**Files:**
- Create: `lib/supabase-server.ts`, `lib/supabase-browser.ts`, `lib/types.ts`

- [ ] **Step 1: Create TypeScript types**

Create `lib/types.ts`:

```ts
export type Course = {
  id: string;
  name: string;
};

export type Hole = {
  id: string;
  course_id: string;
  hole_number: number;
  par: number;
  stroke_index: number;
  yardage: number | null;
};

export type Player = {
  id: string;
  name: string;
  handicap: number;
};

export type Round = {
  id: string;
  name: string;
  format: string;
  order: number;
};

export type Pairing = {
  id: string;
  round_id: string;
  group_number: number;
  tee_time: string | null;
};

export type PairingPlayer = {
  id: string;
  pairing_id: string;
  player_id: string;
};

export type Score = {
  id: string;
  round_id: string;
  player_id: string;
  hole_number: number;
  stableford_points: number;
};
```

- [ ] **Step 2: Create server-side Supabase client**

Create `lib/supabase-server.ts`:

```ts
import { createClient } from "@supabase/supabase-js";

export function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createClient(url, key);
}
```

- [ ] **Step 3: Create browser-side Supabase client**

Create `lib/supabase-browser.ts`:

```ts
import { createClient } from "@supabase/supabase-js";

let client: ReturnType<typeof createClient> | null = null;

export function getSupabase() {
  if (!client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    client = createClient(url, key);
  }
  return client;
}
```

- [ ] **Step 4: Commit**

```bash
git add lib/types.ts lib/supabase-server.ts lib/supabase-browser.ts
git commit -m "feat: add Supabase clients and TypeScript types"
```

---

### Task 4: Scoring Utility (TDD)

**Files:**
- Create: `lib/scoring.ts`, `tests/lib/scoring.test.ts`

- [ ] **Step 1: Write failing tests for scoring calculations**

Create `tests/lib/scoring.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { front9, back9, roundTotal, compTotal } from "@/lib/scoring";
import type { Score } from "@/lib/types";

function makeScores(points: number[]): Score[] {
  return points.map((p, i) => ({
    id: `s${i}`,
    round_id: "r1",
    player_id: "p1",
    hole_number: i + 1,
    stableford_points: p,
  }));
}

describe("front9", () => {
  it("sums holes 1-9", () => {
    const scores = makeScores([2, 3, 2, 2, 1, 4, 2, 3, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(front9(scores)).toBe(21);
  });

  it("returns 0 for empty scores", () => {
    expect(front9([])).toBe(0);
  });

  it("handles partial front 9 (only some holes entered)", () => {
    const scores = makeScores([2, 3, 2]);
    expect(front9(scores)).toBe(7);
  });
});

describe("back9", () => {
  it("sums holes 10-18", () => {
    const scores = makeScores([0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 3, 1, 4, 2, 2, 3, 2, 1]);
    expect(back9(scores)).toBe(20);
  });

  it("returns 0 for empty scores", () => {
    expect(back9([])).toBe(0);
  });
});

describe("roundTotal", () => {
  it("sums all 18 holes", () => {
    const scores = makeScores([2, 3, 2, 2, 1, 4, 2, 3, 2, 2, 3, 1, 4, 2, 2, 3, 2, 1]);
    expect(roundTotal(scores)).toBe(41);
  });
});

describe("compTotal", () => {
  it("sums totals across multiple rounds", () => {
    const round1 = makeScores([2, 3, 2, 2, 1, 4, 2, 3, 2, 2, 3, 1, 4, 2, 2, 3, 2, 1]);
    const round2 = makeScores([3, 2, 2, 3, 2, 2, 3, 2, 2, 3, 2, 2, 3, 2, 2, 3, 2, 2]);
    // round1 = 41, round2 = 42
    expect(compTotal([round1, round2])).toBe(83);
  });

  it("returns 0 for no rounds", () => {
    expect(compTotal([])).toBe(0);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run:
```bash
npx vitest run tests/lib/scoring.test.ts
```

Expected: FAIL — module `@/lib/scoring` not found.

- [ ] **Step 3: Implement scoring functions**

Create `lib/scoring.ts`:

```ts
import type { Score } from "./types";

export function front9(scores: Score[]): number {
  return scores
    .filter((s) => s.hole_number >= 1 && s.hole_number <= 9)
    .reduce((sum, s) => sum + s.stableford_points, 0);
}

export function back9(scores: Score[]): number {
  return scores
    .filter((s) => s.hole_number >= 10 && s.hole_number <= 18)
    .reduce((sum, s) => sum + s.stableford_points, 0);
}

export function roundTotal(scores: Score[]): number {
  return scores.reduce((sum, s) => sum + s.stableford_points, 0);
}

export function compTotal(rounds: Score[][]): number {
  return rounds.reduce((sum, round) => sum + roundTotal(round), 0);
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run:
```bash
npx vitest run tests/lib/scoring.test.ts
```

Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/scoring.ts tests/lib/scoring.test.ts
git commit -m "feat: add scoring utility with tests"
```

---

### Task 5: Auth Utility (TDD)

**Files:**
- Create: `lib/auth.ts`, `tests/lib/auth.test.ts`

- [ ] **Step 1: Write failing tests for auth helpers**

Create `tests/lib/auth.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { checkPassword, AUTH_COOKIE_NAME } from "@/lib/auth";

describe("checkPassword", () => {
  beforeEach(() => {
    vi.stubEnv("ADMIN_PASSWORD", "secret123");
  });

  it("returns true for correct password", () => {
    expect(checkPassword("secret123")).toBe(true);
  });

  it("returns false for incorrect password", () => {
    expect(checkPassword("wrong")).toBe(false);
  });

  it("returns false for empty password", () => {
    expect(checkPassword("")).toBe(false);
  });
});

describe("AUTH_COOKIE_NAME", () => {
  it("is a string", () => {
    expect(typeof AUTH_COOKIE_NAME).toBe("string");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run:
```bash
npx vitest run tests/lib/auth.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement auth helpers**

Create `lib/auth.ts`:

```ts
export const AUTH_COOKIE_NAME = "golf_admin_session";

export function checkPassword(password: string): boolean {
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword || !password) return false;
  return password === adminPassword;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run:
```bash
npx vitest run tests/lib/auth.test.ts
```

Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/auth.ts tests/lib/auth.test.ts
git commit -m "feat: add auth utility with tests"
```

---

### Task 6: Admin Login API Route & Page

**Files:**
- Create: `app/api/admin/login/route.ts`, `app/api/admin/logout/route.ts`, `app/admin/login/page.tsx`

- [ ] **Step 1: Create login API route**

Create `app/api/admin/login/route.ts`:

```ts
import { NextRequest, NextResponse } from "next/server";
import { checkPassword, AUTH_COOKIE_NAME } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const { password } = await request.json();

  if (!checkPassword(password)) {
    return NextResponse.json({ error: "Invalid password" }, { status: 401 });
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set(AUTH_COOKIE_NAME, "authenticated", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24, // 24 hours
    path: "/",
  });

  return response;
}
```

- [ ] **Step 2: Create logout API route**

Create `app/api/admin/logout/route.ts`:

```ts
import { NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json({ success: true });
  response.cookies.set(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
  return response;
}
```

- [ ] **Step 3: Create login page**

Create `app/admin/login/page.tsx`:

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });

    if (res.ok) {
      router.push("/admin");
    } else {
      setError("Wrong password");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold text-center text-gray-900">Admin Login</h1>
        {error && <p className="text-red-600 text-sm text-center">{error}</p>}
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter admin password"
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-gray-900"
          autoFocus
        />
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50"
        >
          {loading ? "Logging in..." : "Log in"}
        </button>
      </form>
    </div>
  );
}
```

- [ ] **Step 4: Verify login flow manually**

Run:
```bash
npm run dev
```

1. Go to http://localhost:3000/admin/login
2. Enter wrong password → see "Wrong password"
3. Enter correct password (from `.env.local`) → redirected to `/admin`

- [ ] **Step 5: Commit**

```bash
git add app/api/admin/login/route.ts app/api/admin/logout/route.ts app/admin/login/page.tsx
git commit -m "feat: add admin login/logout API and login page"
```

---

### Task 7: Admin Layout with Auth Guard

**Files:**
- Create: `app/admin/layout.tsx`, `app/admin/page.tsx`
- Create: `middleware.ts` (project root)

- [ ] **Step 1: Create middleware to protect admin routes**

Create `middleware.ts` in the project root:

```ts
import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/auth";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Don't protect the login page or login API
  if (pathname === "/admin/login" || pathname.startsWith("/api/admin/login")) {
    return NextResponse.next();
  }

  // Protect all other /admin routes and /api/admin routes
  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    const cookie = request.cookies.get(AUTH_COOKIE_NAME);
    if (!cookie || cookie.value !== "authenticated") {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
```

- [ ] **Step 2: Create admin layout with navigation**

Create `app/admin/layout.tsx`:

```tsx
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

const navItems = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/course", label: "Course" },
  { href: "/admin/players", label: "Players" },
  { href: "/admin/rounds", label: "Rounds" },
  { href: "/admin/scores", label: "Scores" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-green-700 text-white px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4 overflow-x-auto">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-sm font-medium whitespace-nowrap hover:text-green-200"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <button
            onClick={handleLogout}
            className="text-sm font-medium whitespace-nowrap hover:text-green-200 ml-4"
          >
            Logout
          </button>
        </div>
      </nav>
      <main className="max-w-4xl mx-auto px-4 py-6">{children}</main>
    </div>
  );
}
```

- [ ] **Step 3: Create admin dashboard page**

Create `app/admin/page.tsx`:

```tsx
import Link from "next/link";

const sections = [
  { href: "/admin/course", title: "Course", description: "Set course name and hole details" },
  { href: "/admin/players", title: "Players", description: "Add and manage the 16 players" },
  { href: "/admin/rounds", title: "Rounds", description: "Create rounds and set up pairings" },
  { href: "/admin/scores", title: "Scores", description: "Enter stableford scores per round" },
];

export default function AdminDashboard() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Admin Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {sections.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            className="block p-6 bg-white rounded-lg shadow hover:shadow-md transition-shadow"
          >
            <h2 className="text-lg font-semibold text-gray-900">{section.title}</h2>
            <p className="text-sm text-gray-600 mt-1">{section.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Verify auth guard manually**

Run:
```bash
npm run dev
```

1. Go to http://localhost:3000/admin → should redirect to `/admin/login`
2. Log in → should see dashboard with nav and 4 cards
3. Click Logout → should redirect to login

- [ ] **Step 5: Commit**

```bash
git add middleware.ts app/admin/layout.tsx app/admin/page.tsx
git commit -m "feat: add admin layout, dashboard, and auth middleware"
```

---

### Task 8: Course & Holes Admin API

**Files:**
- Create: `app/api/admin/course/route.ts`, `app/api/admin/holes/route.ts`

- [ ] **Step 1: Create course API route**

Create `app/api/admin/course/route.ts`:

```ts
import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

export async function GET() {
  const supabase = getSupabase();
  const { data, error } = await supabase.from("course").select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const supabase = getSupabase();
  const { name } = await request.json();

  // Get the single course row
  const { data: existing } = await supabase.from("course").select("id").single();
  if (!existing) return NextResponse.json({ error: "No course row found" }, { status: 500 });

  const { data, error } = await supabase
    .from("course")
    .update({ name })
    .eq("id", existing.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
```

- [ ] **Step 2: Create holes API route**

Create `app/api/admin/holes/route.ts`:

```ts
import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

export async function GET() {
  const supabase = getSupabase();
  const { data: course } = await supabase.from("course").select("id").single();
  if (!course) return NextResponse.json({ error: "No course found" }, { status: 500 });

  const { data, error } = await supabase
    .from("holes")
    .select("*")
    .eq("course_id", course.id)
    .order("hole_number");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const supabase = getSupabase();
  const { data: course } = await supabase.from("course").select("id").single();
  if (!course) return NextResponse.json({ error: "No course found" }, { status: 500 });

  const holes = await request.json(); // Array of { hole_number, par, stroke_index, yardage }

  // Upsert all 18 holes
  const rows = holes.map((h: { hole_number: number; par: number; stroke_index: number; yardage?: number }) => ({
    course_id: course.id,
    hole_number: h.hole_number,
    par: h.par,
    stroke_index: h.stroke_index,
    yardage: h.yardage ?? null,
  }));

  const { data, error } = await supabase
    .from("holes")
    .upsert(rows, { onConflict: "course_id,hole_number" })
    .select();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
```

- [ ] **Step 3: Commit**

```bash
git add app/api/admin/course/route.ts app/api/admin/holes/route.ts
git commit -m "feat: add course and holes API routes"
```

---

### Task 9: Course Admin Page

**Files:**
- Create: `app/admin/course/page.tsx`

- [ ] **Step 1: Create the course admin page**

Create `app/admin/course/page.tsx`:

```tsx
"use client";

import { useState, useEffect } from "react";

type HoleRow = {
  hole_number: number;
  par: number;
  stroke_index: number;
  yardage: string;
};

function emptyHoles(): HoleRow[] {
  return Array.from({ length: 18 }, (_, i) => ({
    hole_number: i + 1,
    par: 4,
    stroke_index: i + 1,
    yardage: "",
  }));
}

export default function CoursePage() {
  const [courseName, setCourseName] = useState("");
  const [holes, setHoles] = useState<HoleRow[]>(emptyHoles());
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/admin/course")
      .then((r) => r.json())
      .then((data) => {
        if (data.name) setCourseName(data.name);
      });

    fetch("/api/admin/holes")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const mapped = emptyHoles().map((h) => {
            const existing = data.find((d: { hole_number: number }) => d.hole_number === h.hole_number);
            if (existing) {
              return {
                hole_number: existing.hole_number,
                par: existing.par,
                stroke_index: existing.stroke_index,
                yardage: existing.yardage?.toString() ?? "",
              };
            }
            return h;
          });
          setHoles(mapped);
        }
      });
  }, []);

  function updateHole(index: number, field: keyof HoleRow, value: string) {
    setHoles((prev) => {
      const updated = [...prev];
      if (field === "yardage") {
        updated[index] = { ...updated[index], yardage: value };
      } else if (field === "par" || field === "stroke_index") {
        updated[index] = { ...updated[index], [field]: parseInt(value) || 0 };
      }
      return updated;
    });
  }

  async function handleSave() {
    setSaving(true);
    setMessage("");

    await fetch("/api/admin/course", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: courseName }),
    });

    const holesPayload = holes.map((h) => ({
      hole_number: h.hole_number,
      par: h.par,
      stroke_index: h.stroke_index,
      yardage: h.yardage ? parseInt(h.yardage) : null,
    }));

    const res = await fetch("/api/admin/holes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(holesPayload),
    });

    setSaving(false);
    setMessage(res.ok ? "Saved!" : "Error saving");
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Course Setup</h1>

      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-1">Course Name</label>
        <input
          type="text"
          value={courseName}
          onChange={(e) => setCourseName(e.target.value)}
          className="w-full max-w-md px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
          placeholder="e.g. Royal Troon"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-600">
              <th className="py-2 pr-3">Hole</th>
              <th className="py-2 pr-3">Par</th>
              <th className="py-2 pr-3">SI</th>
              <th className="py-2">Yardage</th>
            </tr>
          </thead>
          <tbody>
            {holes.map((hole, i) => (
              <tr key={hole.hole_number} className={i === 8 ? "border-b-2 border-gray-300" : ""}>
                <td className="py-1 pr-3 font-medium text-gray-900">{hole.hole_number}</td>
                <td className="py-1 pr-3">
                  <input
                    type="number"
                    value={hole.par}
                    onChange={(e) => updateHole(i, "par", e.target.value)}
                    className="w-16 px-2 py-1 border border-gray-300 rounded text-gray-900"
                    min={3}
                    max={5}
                  />
                </td>
                <td className="py-1 pr-3">
                  <input
                    type="number"
                    value={hole.stroke_index}
                    onChange={(e) => updateHole(i, "stroke_index", e.target.value)}
                    className="w-16 px-2 py-1 border border-gray-300 rounded text-gray-900"
                    min={1}
                    max={18}
                  />
                </td>
                <td className="py-1">
                  <input
                    type="number"
                    value={hole.yardage}
                    onChange={(e) => updateHole(i, "yardage", e.target.value)}
                    className="w-20 px-2 py-1 border border-gray-300 rounded text-gray-900"
                    placeholder="—"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex items-center gap-4">
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Course"}
        </button>
        {message && <span className="text-sm text-gray-600">{message}</span>}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify manually**

Run `npm run dev`, log in, click Course → should see form with 18 hole rows.

- [ ] **Step 3: Commit**

```bash
git add app/admin/course/page.tsx
git commit -m "feat: add course admin page"
```

---

### Task 10: Players Admin API & Page

**Files:**
- Create: `app/api/admin/players/route.ts`, `app/admin/players/page.tsx`

- [ ] **Step 1: Create players API route**

Create `app/api/admin/players/route.ts`:

```ts
import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

export async function GET() {
  const supabase = getSupabase();
  const { data, error } = await supabase.from("players").select("*").order("name");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const supabase = getSupabase();
  const { name, handicap } = await request.json();
  const { data, error } = await supabase.from("players").insert({ name, handicap }).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function PUT(request: NextRequest) {
  const supabase = getSupabase();
  const { id, name, handicap } = await request.json();
  const { data, error } = await supabase
    .from("players")
    .update({ name, handicap })
    .eq("id", id)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function DELETE(request: NextRequest) {
  const supabase = getSupabase();
  const { id } = await request.json();
  const { error } = await supabase.from("players").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
```

- [ ] **Step 2: Create players admin page**

Create `app/admin/players/page.tsx`:

```tsx
"use client";

import { useState, useEffect } from "react";
import type { Player } from "@/lib/types";

export default function PlayersPage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [name, setName] = useState("");
  const [handicap, setHandicap] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editHandicap, setEditHandicap] = useState("");

  async function loadPlayers() {
    const res = await fetch("/api/admin/players");
    const data = await res.json();
    if (Array.isArray(data)) setPlayers(data);
  }

  useEffect(() => {
    loadPlayers();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await fetch("/api/admin/players", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), handicap: parseFloat(handicap) || 0 }),
    });
    setName("");
    setHandicap("");
    loadPlayers();
  }

  async function handleUpdate(id: string) {
    await fetch("/api/admin/players", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, name: editName.trim(), handicap: parseFloat(editHandicap) || 0 }),
    });
    setEditingId(null);
    loadPlayers();
  }

  async function handleDelete(id: string) {
    if (!confirm("Remove this player?")) return;
    await fetch("/api/admin/players", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    loadPlayers();
  }

  function startEdit(player: Player) {
    setEditingId(player.id);
    setEditName(player.name);
    setEditHandicap(player.handicap.toString());
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Players ({players.length}/16)</h1>

      <form onSubmit={handleAdd} className="flex gap-2 mb-6">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Player name"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
        />
        <input
          type="number"
          value={handicap}
          onChange={(e) => setHandicap(e.target.value)}
          placeholder="Handicap"
          className="w-24 px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
          step="0.1"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700"
        >
          Add
        </button>
      </form>

      <ul className="space-y-2">
        {players.map((player) => (
          <li key={player.id} className="flex items-center gap-3 bg-white p-3 rounded-lg shadow-sm">
            {editingId === player.id ? (
              <>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="flex-1 px-3 py-1 border border-gray-300 rounded text-gray-900"
                />
                <input
                  type="number"
                  value={editHandicap}
                  onChange={(e) => setEditHandicap(e.target.value)}
                  className="w-20 px-3 py-1 border border-gray-300 rounded text-gray-900"
                  step="0.1"
                />
                <button
                  onClick={() => handleUpdate(player.id)}
                  className="text-sm text-green-600 font-medium"
                >
                  Save
                </button>
                <button
                  onClick={() => setEditingId(null)}
                  className="text-sm text-gray-500"
                >
                  Cancel
                </button>
              </>
            ) : (
              <>
                <span className="flex-1 text-gray-900 font-medium">{player.name}</span>
                <span className="text-sm text-gray-500">HC {player.handicap}</span>
                <button onClick={() => startEdit(player)} className="text-sm text-blue-600">
                  Edit
                </button>
                <button onClick={() => handleDelete(player.id)} className="text-sm text-red-600">
                  Remove
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
```

- [ ] **Step 3: Verify manually**

Run `npm run dev`, log in, click Players → add a few players, edit one, delete one.

- [ ] **Step 4: Commit**

```bash
git add app/api/admin/players/route.ts app/admin/players/page.tsx
git commit -m "feat: add players admin API and page"
```

---

### Task 11: Rounds & Pairings Admin API

**Files:**
- Create: `app/api/admin/rounds/route.ts`, `app/api/admin/pairings/route.ts`

- [ ] **Step 1: Create rounds API route**

Create `app/api/admin/rounds/route.ts`:

```ts
import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

export async function GET() {
  const supabase = getSupabase();
  const { data, error } = await supabase.from("rounds").select("*").order("order");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const supabase = getSupabase();
  const body = await request.json();
  const { data, error } = await supabase
    .from("rounds")
    .insert({ name: body.name, format: body.format, order: body.order })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function PUT(request: NextRequest) {
  const supabase = getSupabase();
  const { id, name, format, order } = await request.json();
  const { data, error } = await supabase
    .from("rounds")
    .update({ name, format, order })
    .eq("id", id)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function DELETE(request: NextRequest) {
  const supabase = getSupabase();
  const { id } = await request.json();
  const { error } = await supabase.from("rounds").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
```

- [ ] **Step 2: Create pairings API route**

Create `app/api/admin/pairings/route.ts`:

```ts
import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

export async function GET(request: NextRequest) {
  const supabase = getSupabase();
  const roundId = request.nextUrl.searchParams.get("round_id");
  if (!roundId) return NextResponse.json({ error: "round_id required" }, { status: 400 });

  const { data: pairings, error: pErr } = await supabase
    .from("pairings")
    .select("*")
    .eq("round_id", roundId)
    .order("group_number");

  if (pErr) return NextResponse.json({ error: pErr.message }, { status: 500 });

  // Fetch pairing_players for all pairings
  const pairingIds = (pairings || []).map((p: { id: string }) => p.id);
  let pairingPlayers: { pairing_id: string; player_id: string }[] = [];
  if (pairingIds.length > 0) {
    const { data } = await supabase
      .from("pairing_players")
      .select("*")
      .in("pairing_id", pairingIds);
    pairingPlayers = data || [];
  }

  // Attach players to each pairing
  const result = (pairings || []).map((p: { id: string }) => ({
    ...p,
    player_ids: pairingPlayers
      .filter((pp) => pp.pairing_id === p.id)
      .map((pp) => pp.player_id),
  }));

  return NextResponse.json(result);
}

export async function POST(request: NextRequest) {
  const supabase = getSupabase();
  const { round_id, group_number, tee_time, player_ids } = await request.json();

  // Create pairing
  const { data: pairing, error: pErr } = await supabase
    .from("pairings")
    .insert({ round_id, group_number, tee_time: tee_time || null })
    .select()
    .single();

  if (pErr) return NextResponse.json({ error: pErr.message }, { status: 500 });

  // Add players to pairing
  if (player_ids && player_ids.length > 0) {
    const rows = player_ids.map((pid: string) => ({
      pairing_id: pairing.id,
      player_id: pid,
    }));
    const { error: ppErr } = await supabase.from("pairing_players").insert(rows);
    if (ppErr) return NextResponse.json({ error: ppErr.message }, { status: 500 });
  }

  return NextResponse.json({ ...pairing, player_ids: player_ids || [] });
}

export async function PUT(request: NextRequest) {
  const supabase = getSupabase();
  const { id, group_number, tee_time, player_ids } = await request.json();

  const { error: pErr } = await supabase
    .from("pairings")
    .update({ group_number, tee_time: tee_time || null })
    .eq("id", id);

  if (pErr) return NextResponse.json({ error: pErr.message }, { status: 500 });

  // Replace pairing_players: delete existing, insert new
  await supabase.from("pairing_players").delete().eq("pairing_id", id);
  if (player_ids && player_ids.length > 0) {
    const rows = player_ids.map((pid: string) => ({
      pairing_id: id,
      player_id: pid,
    }));
    await supabase.from("pairing_players").insert(rows);
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest) {
  const supabase = getSupabase();
  const { id } = await request.json();
  // pairing_players cascade-deletes
  const { error } = await supabase.from("pairings").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
```

- [ ] **Step 3: Commit**

```bash
git add app/api/admin/rounds/route.ts app/api/admin/pairings/route.ts
git commit -m "feat: add rounds and pairings API routes"
```

---

### Task 12: Rounds & Pairings Admin Page

**Files:**
- Create: `app/admin/rounds/page.tsx`

- [ ] **Step 1: Create rounds admin page**

Create `app/admin/rounds/page.tsx`:

```tsx
"use client";

import { useState, useEffect } from "react";
import type { Round, Player } from "@/lib/types";

type PairingWithPlayers = {
  id: string;
  round_id: string;
  group_number: number;
  tee_time: string | null;
  player_ids: string[];
};

export default function RoundsPage() {
  const [rounds, setRounds] = useState<Round[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [selectedRoundId, setSelectedRoundId] = useState<string | null>(null);
  const [pairings, setPairings] = useState<PairingWithPlayers[]>([]);

  // New round form
  const [roundName, setRoundName] = useState("");
  const [roundFormat, setRoundFormat] = useState("singles_stableford");

  // New pairing form
  const [newGroupNumber, setNewGroupNumber] = useState(1);
  const [newTeeTime, setNewTeeTime] = useState("");
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<string[]>([]);

  async function loadRounds() {
    const res = await fetch("/api/admin/rounds");
    const data = await res.json();
    if (Array.isArray(data)) setRounds(data);
  }

  async function loadPlayers() {
    const res = await fetch("/api/admin/players");
    const data = await res.json();
    if (Array.isArray(data)) setPlayers(data);
  }

  async function loadPairings(roundId: string) {
    const res = await fetch(`/api/admin/pairings?round_id=${roundId}`);
    const data = await res.json();
    if (Array.isArray(data)) setPairings(data);
  }

  useEffect(() => {
    loadRounds();
    loadPlayers();
  }, []);

  useEffect(() => {
    if (selectedRoundId) loadPairings(selectedRoundId);
  }, [selectedRoundId]);

  async function handleAddRound(e: React.FormEvent) {
    e.preventDefault();
    if (!roundName.trim()) return;
    await fetch("/api/admin/rounds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: roundName.trim(),
        format: roundFormat,
        order: rounds.length,
      }),
    });
    setRoundName("");
    loadRounds();
  }

  async function handleDeleteRound(id: string) {
    if (!confirm("Delete this round and all its pairings?")) return;
    await fetch("/api/admin/rounds", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (selectedRoundId === id) {
      setSelectedRoundId(null);
      setPairings([]);
    }
    loadRounds();
  }

  async function handleAddPairing(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRoundId || selectedPlayerIds.length === 0) return;
    await fetch("/api/admin/pairings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        round_id: selectedRoundId,
        group_number: newGroupNumber,
        tee_time: newTeeTime || null,
        player_ids: selectedPlayerIds,
      }),
    });
    setSelectedPlayerIds([]);
    setNewGroupNumber((prev) => prev + 1);
    setNewTeeTime("");
    loadPairings(selectedRoundId);
  }

  async function handleDeletePairing(id: string) {
    if (!confirm("Remove this group?")) return;
    await fetch("/api/admin/pairings", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (selectedRoundId) loadPairings(selectedRoundId);
  }

  function togglePlayer(playerId: string) {
    setSelectedPlayerIds((prev) =>
      prev.includes(playerId) ? prev.filter((id) => id !== playerId) : [...prev, playerId]
    );
  }

  // Players already assigned to a pairing in the selected round
  const assignedPlayerIds = pairings.flatMap((p) => p.player_ids);

  function playerName(id: string) {
    return players.find((p) => p.id === id)?.name ?? "Unknown";
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Rounds & Pairings</h1>

      {/* Add Round */}
      <form onSubmit={handleAddRound} className="flex gap-2 mb-4">
        <input
          type="text"
          value={roundName}
          onChange={(e) => setRoundName(e.target.value)}
          placeholder="Round name (e.g. Singles AM)"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
        />
        <select
          value={roundFormat}
          onChange={(e) => setRoundFormat(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
        >
          <option value="singles_stableford">Singles</option>
          <option value="pairs_stableford">Pairs</option>
        </select>
        <button
          type="submit"
          className="px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700"
        >
          Add Round
        </button>
      </form>

      {/* Round List */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {rounds.map((round) => (
          <div key={round.id} className="flex items-center gap-1">
            <button
              onClick={() => setSelectedRoundId(round.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${
                selectedRoundId === round.id
                  ? "bg-green-600 text-white"
                  : "bg-white text-gray-700 border border-gray-300"
              }`}
            >
              {round.name}
            </button>
            <button
              onClick={() => handleDeleteRound(round.id)}
              className="text-red-500 text-xs px-1"
            >
              x
            </button>
          </div>
        ))}
      </div>

      {/* Pairings for Selected Round */}
      {selectedRoundId && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Pairings for {rounds.find((r) => r.id === selectedRoundId)?.name}
          </h2>

          {/* Existing Pairings */}
          <div className="space-y-3 mb-6">
            {pairings.map((pairing) => (
              <div key={pairing.id} className="bg-white p-4 rounded-lg shadow-sm flex items-start justify-between">
                <div>
                  <div className="font-medium text-gray-900">
                    Group {pairing.group_number}
                    {pairing.tee_time && (
                      <span className="text-sm text-gray-500 ml-2">{pairing.tee_time}</span>
                    )}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    {pairing.player_ids.map((pid) => playerName(pid)).join(", ")}
                  </div>
                </div>
                <button
                  onClick={() => handleDeletePairing(pairing.id)}
                  className="text-sm text-red-600"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          {/* Add Pairing */}
          <form onSubmit={handleAddPairing} className="bg-gray-100 p-4 rounded-lg">
            <h3 className="font-medium text-gray-900 mb-3">Add Group</h3>
            <div className="flex gap-3 mb-3">
              <div>
                <label className="block text-xs text-gray-600 mb-1">Group #</label>
                <input
                  type="number"
                  value={newGroupNumber}
                  onChange={(e) => setNewGroupNumber(parseInt(e.target.value) || 1)}
                  className="w-20 px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                  min={1}
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Tee Time</label>
                <input
                  type="text"
                  value={newTeeTime}
                  onChange={(e) => setNewTeeTime(e.target.value)}
                  placeholder="e.g. 08:30"
                  className="w-28 px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                />
              </div>
            </div>
            <div className="mb-3">
              <label className="block text-xs text-gray-600 mb-1">Select Players</label>
              <div className="flex flex-wrap gap-2">
                {players
                  .filter((p) => !assignedPlayerIds.includes(p.id))
                  .map((player) => (
                    <button
                      key={player.id}
                      type="button"
                      onClick={() => togglePlayer(player.id)}
                      className={`px-3 py-1 rounded-full text-sm ${
                        selectedPlayerIds.includes(player.id)
                          ? "bg-green-600 text-white"
                          : "bg-white text-gray-700 border border-gray-300"
                      }`}
                    >
                      {player.name}
                    </button>
                  ))}
              </div>
            </div>
            <button
              type="submit"
              disabled={selectedPlayerIds.length === 0}
              className="px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50"
            >
              Add Group
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Verify manually**

Run `npm run dev`, log in, click Rounds → create a round, add groups with players.

- [ ] **Step 3: Commit**

```bash
git add app/admin/rounds/page.tsx
git commit -m "feat: add rounds and pairings admin page"
```

---

### Task 13: Scores Admin API

**Files:**
- Create: `app/api/admin/scores/route.ts`

- [ ] **Step 1: Create scores API route**

Create `app/api/admin/scores/route.ts`:

```ts
import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

export async function GET(request: NextRequest) {
  const supabase = getSupabase();
  const roundId = request.nextUrl.searchParams.get("round_id");
  const playerId = request.nextUrl.searchParams.get("player_id");

  let query = supabase.from("scores").select("*").order("hole_number");
  if (roundId) query = query.eq("round_id", roundId);
  if (playerId) query = query.eq("player_id", playerId);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const supabase = getSupabase();
  const { round_id, player_id, scores } = await request.json();
  // scores is an array of { hole_number, stableford_points }

  const rows = scores.map((s: { hole_number: number; stableford_points: number }) => ({
    round_id,
    player_id,
    hole_number: s.hole_number,
    stableford_points: s.stableford_points,
  }));

  const { data, error } = await supabase
    .from("scores")
    .upsert(rows, { onConflict: "round_id,player_id,hole_number" })
    .select();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
```

- [ ] **Step 2: Commit**

```bash
git add app/api/admin/scores/route.ts
git commit -m "feat: add scores API route"
```

---

### Task 14: Scores Admin Page

**Files:**
- Create: `app/admin/scores/page.tsx`

- [ ] **Step 1: Create scores admin page**

Create `app/admin/scores/page.tsx`:

```tsx
"use client";

import { useState, useEffect } from "react";
import { front9, back9, roundTotal } from "@/lib/scoring";
import type { Round, Player, Score } from "@/lib/types";

export default function ScoresPage() {
  const [rounds, setRounds] = useState<Round[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [selectedRoundId, setSelectedRoundId] = useState<string | null>(null);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [holeScores, setHoleScores] = useState<number[]>(Array(18).fill(0));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/admin/rounds").then((r) => r.json()).then((d) => {
      if (Array.isArray(d)) setRounds(d);
    });
    fetch("/api/admin/players").then((r) => r.json()).then((d) => {
      if (Array.isArray(d)) setPlayers(d);
    });
  }, []);

  useEffect(() => {
    if (!selectedRoundId || !selectedPlayerId) return;
    fetch(`/api/admin/scores?round_id=${selectedRoundId}&player_id=${selectedPlayerId}`)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) {
          const scores = Array(18).fill(0);
          data.forEach((s: Score) => {
            if (s.hole_number >= 1 && s.hole_number <= 18) {
              scores[s.hole_number - 1] = s.stableford_points;
            }
          });
          setHoleScores(scores);
        }
      });
  }, [selectedRoundId, selectedPlayerId]);

  function updateScore(index: number, value: string) {
    setHoleScores((prev) => {
      const updated = [...prev];
      updated[index] = parseInt(value) || 0;
      return updated;
    });
  }

  async function handleSave() {
    if (!selectedRoundId || !selectedPlayerId) return;
    setSaving(true);
    setMessage("");

    const scores = holeScores.map((points, i) => ({
      hole_number: i + 1,
      stableford_points: points,
    }));

    const res = await fetch("/api/admin/scores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        round_id: selectedRoundId,
        player_id: selectedPlayerId,
        scores,
      }),
    });

    setSaving(false);
    setMessage(res.ok ? "Saved!" : "Error saving");
  }

  // Build Score objects for the scoring util
  const scoreObjects: Score[] = holeScores.map((points, i) => ({
    id: "",
    round_id: selectedRoundId || "",
    player_id: selectedPlayerId || "",
    hole_number: i + 1,
    stableford_points: points,
  }));

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Enter Scores</h1>

      <div className="flex gap-3 mb-6">
        <select
          value={selectedRoundId || ""}
          onChange={(e) => {
            setSelectedRoundId(e.target.value || null);
            setSelectedPlayerId(null);
            setHoleScores(Array(18).fill(0));
            setMessage("");
          }}
          className="px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
        >
          <option value="">Select round...</option>
          {rounds.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </select>

        <select
          value={selectedPlayerId || ""}
          onChange={(e) => {
            setSelectedPlayerId(e.target.value || null);
            setMessage("");
          }}
          className="px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
          disabled={!selectedRoundId}
        >
          <option value="">Select player...</option>
          {players.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      {selectedRoundId && selectedPlayerId && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-600">
                  <th className="py-2 pr-3">Hole</th>
                  <th className="py-2">Points</th>
                </tr>
              </thead>
              <tbody>
                {holeScores.map((score, i) => (
                  <tr
                    key={i}
                    className={i === 8 ? "border-b-2 border-gray-300" : ""}
                  >
                    <td className="py-1 pr-3 font-medium text-gray-900">{i + 1}</td>
                    <td className="py-1">
                      <input
                        type="number"
                        value={score}
                        onChange={(e) => updateScore(i, e.target.value)}
                        className="w-20 px-2 py-1 border border-gray-300 rounded text-gray-900"
                        min={0}
                        max={6}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 bg-white p-4 rounded-lg shadow-sm">
            <div className="flex gap-6 text-sm">
              <div>
                <span className="text-gray-500">Front 9:</span>{" "}
                <span className="font-bold text-gray-900">{front9(scoreObjects)}</span>
              </div>
              <div>
                <span className="text-gray-500">Back 9:</span>{" "}
                <span className="font-bold text-gray-900">{back9(scoreObjects)}</span>
              </div>
              <div>
                <span className="text-gray-500">Total:</span>{" "}
                <span className="font-bold text-gray-900">{roundTotal(scoreObjects)}</span>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-4">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Scores"}
            </button>
            {message && <span className="text-sm text-gray-600">{message}</span>}
          </div>
        </>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Verify manually**

Run `npm run dev`, log in, click Scores → select a round and player → enter some scores → save → see front 9 / back 9 / total update.

- [ ] **Step 3: Commit**

```bash
git add app/admin/scores/page.tsx
git commit -m "feat: add scores admin page"
```

---

### Task 15: Public Homepage

**Files:**
- Modify: `app/page.tsx`

- [ ] **Step 1: Build the public homepage**

Replace the contents of `app/page.tsx` with:

```tsx
import { Fragment } from "react";
import { getSupabase } from "@/lib/supabase-server";
import { front9, back9, roundTotal } from "@/lib/scoring";
import type { Round, Player, Score } from "@/lib/types";

export const dynamic = "force-dynamic";

type PairingRow = {
  id: string;
  round_id: string;
  group_number: number;
  tee_time: string | null;
};

type PairingPlayerRow = {
  pairing_id: string;
  player_id: string;
};

async function getData() {
  const supabase = getSupabase();

  const [
    { data: course },
    { data: players },
    { data: rounds },
    { data: pairings },
    { data: pairingPlayers },
    { data: scores },
  ] = await Promise.all([
    supabase.from("course").select("*").single(),
    supabase.from("players").select("*").order("name"),
    supabase.from("rounds").select("*").order("order"),
    supabase.from("pairings").select("*").order("group_number"),
    supabase.from("pairing_players").select("*"),
    supabase.from("scores").select("*").order("hole_number"),
  ]);

  return {
    course,
    players: (players || []) as Player[],
    rounds: (rounds || []) as Round[],
    pairings: (pairings || []) as PairingRow[],
    pairingPlayers: (pairingPlayers || []) as PairingPlayerRow[],
    scores: (scores || []) as Score[],
  };
}

export default async function HomePage() {
  const { course, players, rounds, pairings, pairingPlayers, scores } = await getData();

  function playerName(id: string) {
    return players.find((p) => p.id === id)?.name ?? "Unknown";
  }

  // Build leaderboard data
  const leaderboard = players.map((player) => {
    const playerScores = scores.filter((s) => s.player_id === player.id);
    const roundData = rounds.map((round) => {
      const rs = playerScores.filter((s) => s.round_id === round.id);
      return { round, f9: front9(rs), b9: back9(rs), total: roundTotal(rs) };
    });
    const compTotal = roundData.reduce((sum, r) => sum + r.total, 0);
    return { player, roundData, compTotal };
  });

  leaderboard.sort((a, b) => b.compTotal - a.compTotal);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-green-700 text-white px-4 py-6 text-center">
        <h1 className="text-2xl font-bold">{course?.name || "Golf Comp"}</h1>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-8">
        {/* Pairings */}
        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-4">Pairings</h2>
          {rounds.map((round) => {
            const roundPairings = pairings.filter((p) => p.round_id === round.id);
            if (roundPairings.length === 0) return null;
            return (
              <div key={round.id} className="mb-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-2">{round.name}</h3>
                <div className="space-y-2">
                  {roundPairings.map((pairing) => {
                    const playerIds = pairingPlayers
                      .filter((pp) => pp.pairing_id === pairing.id)
                      .map((pp) => pp.player_id);
                    return (
                      <div key={pairing.id} className="bg-white p-3 rounded-lg shadow-sm">
                        <div className="text-sm text-gray-500">
                          Group {pairing.group_number}
                          {pairing.tee_time && <span className="ml-2">{pairing.tee_time}</span>}
                        </div>
                        <div className="font-medium text-gray-900">
                          {playerIds.map((id) => playerName(id)).join(", ")}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>

        {/* Leaderboard */}
        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-4">Leaderboard</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm bg-white rounded-lg shadow-sm">
              <thead>
                <tr className="text-left text-gray-600 border-b">
                  <th className="py-3 px-3">#</th>
                  <th className="py-3 px-3">Player</th>
                  {rounds.map((r) => (
                    <th key={r.id} className="py-3 px-2 text-center" colSpan={3}>
                      {r.name}
                    </th>
                  ))}
                  <th className="py-3 px-3 text-center font-bold">Total</th>
                </tr>
                <tr className="text-xs text-gray-400 border-b">
                  <th></th>
                  <th></th>
                  {rounds.map((r) => (
                    <Fragment key={r.id}>
                      <th className="py-1 px-2 text-center">F9</th>
                      <th className="py-1 px-2 text-center">B9</th>
                      <th className="py-1 px-2 text-center">Tot</th>
                    </Fragment>
                  ))}
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((entry, i) => (
                  <tr key={entry.player.id} className="border-b last:border-0">
                    <td className="py-2 px-3 text-gray-500">{i + 1}</td>
                    <td className="py-2 px-3 font-medium text-gray-900 whitespace-nowrap">
                      {entry.player.name}
                    </td>
                    {entry.roundData.map((rd) => (
                      <Fragment key={rd.round.id}>
                        <td className="py-2 px-2 text-center text-gray-600">{rd.f9 || "–"}</td>
                        <td className="py-2 px-2 text-center text-gray-600">{rd.b9 || "–"}</td>
                        <td className="py-2 px-2 text-center font-medium text-gray-900">{rd.total || "–"}</td>
                      </Fragment>
                    ))}
                    <td className="py-2 px-3 text-center font-bold text-green-700">
                      {entry.compTotal || "–"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
```

- [ ] **Step 2: Verify manually**

Run `npm run dev`, go to http://localhost:3000 → should see pairings and leaderboard with any data you've entered via admin.

- [ ] **Step 3: Commit**

```bash
git add app/page.tsx
git commit -m "feat: add public homepage with pairings and leaderboard"
```

---

### Task 16: Root Layout & Styling

**Files:**
- Modify: `app/layout.tsx`

- [ ] **Step 1: Update root layout**

Replace `app/layout.tsx` with:

```tsx
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Golf Comp",
  description: "Annual golf competition companion",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900 antialiased">{children}</body>
    </html>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add app/layout.tsx
git commit -m "feat: update root layout with metadata"
```

---

### Task 17: Run All Tests & Final Verification

- [ ] **Step 1: Run the full test suite**

Run:
```bash
npx vitest run
```

Expected: All tests pass (scoring + auth).

- [ ] **Step 2: Run the dev server and do a full walkthrough**

Run:
```bash
npm run dev
```

Walk through:
1. http://localhost:3000 — public page loads
2. http://localhost:3000/admin — redirects to login
3. Log in → see dashboard
4. Add players, create rounds, set pairings, enter scores
5. Go back to http://localhost:3000 — see pairings and leaderboard with data

- [ ] **Step 3: Run production build**

Run:
```bash
npm run build
```

Expected: Build succeeds with no errors.

- [ ] **Step 4: Commit any fixes**

If the build or tests revealed issues, fix and commit them.

---

### Task 18: Deploy to Vercel

- [ ] **Step 1: Create GitHub repo and push**

```bash
gh repo create golf-comp --public --source=. --push
```

(Or create the repo manually on GitHub and push.)

- [ ] **Step 2: Connect to Vercel**

1. Go to vercel.com, log in, click "Add New Project"
2. Import the GitHub repo
3. Set environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL` — from your Supabase project settings
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — from your Supabase project settings
   - `ADMIN_PASSWORD` — your chosen admin password
4. Deploy

- [ ] **Step 3: Verify the live site**

1. Open the Vercel URL → public page loads
2. Go to `/admin/login` → log in → manage data
3. Share the URL in the WhatsApp group

- [ ] **Step 4: Commit Vercel config if needed**

```bash
git add -A && git commit -m "chore: vercel deployment config"
```
