# Competition Scoping Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a top-level "Competition" entity so the app supports multiple independent competitions, each with its own course, players, rounds, pairings, and scores.

**Architecture:** New `competitions` table becomes the root entity. `course`, `players`, and `rounds` gain a `competition_id` FK. Admin UI gets a competition switcher in the nav bar that scopes all pages. Public page shows the active competition.

**Tech Stack:** Next.js 16 (App Router), Supabase (Postgres), TypeScript, Tailwind CSS

---

## File Structure

| File | Action | Responsibility |
|------|--------|---------------|
| `supabase/schema.sql` | Modify | Add `competitions` table, add `competition_id` FK to `course`, `players`, `rounds` |
| `supabase/migration.sql` | Create | Migration script for existing data |
| `lib/types.ts` | Modify | Add `Competition` type, update `Course`, `Player`, `Round` types |
| `app/api/admin/competitions/route.ts` | Create | CRUD API for competitions |
| `app/api/admin/course/route.ts` | Modify | Scope by `competition_id` |
| `app/api/admin/holes/route.ts` | Modify | Scope through course's `competition_id` |
| `app/api/admin/players/route.ts` | Modify | Scope by `competition_id` |
| `app/api/admin/rounds/route.ts` | Modify | Scope by `competition_id` |
| `app/api/admin/scores/route.ts` | Modify | No direct changes needed (scoped through rounds/players) |
| `app/api/admin/pairings/route.ts` | Modify | No direct changes needed (scoped through rounds) |
| `lib/competition-cookie.ts` | Create | Helper to get/set the selected competition cookie |
| `app/admin/layout.tsx` | Modify | Add competition switcher dropdown to nav |
| `app/admin/page.tsx` | Modify | Add Competitions card to dashboard |
| `app/admin/competitions/page.tsx` | Create | Competition management page |
| `app/admin/course/page.tsx` | Modify | Pass `competition_id` to API calls |
| `app/admin/players/page.tsx` | Modify | Pass `competition_id` to API calls |
| `app/admin/rounds/page.tsx` | Modify | Pass `competition_id` to API calls |
| `app/admin/scores/page.tsx` | Modify | Pass `competition_id` to API calls |
| `app/page.tsx` | Modify | Fetch active competition, scope all queries |

---

### Task 1: Database Schema & Migration

**Files:**
- Modify: `supabase/schema.sql`
- Create: `supabase/migration.sql`

- [ ] **Step 1: Update schema.sql with competitions table and FKs**

Add the `competitions` table before the `course` table, and add `competition_id` FK to `course`, `players`, and `rounds`:

```sql
-- Competitions
create table competitions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  status text not null default 'active',
  created_at timestamptz not null default now()
);
```

Update the `course` table definition:

```sql
create table course (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references competitions(id) on delete cascade,
  name text not null default ''
);
```

Update the `players` table definition:

```sql
create table players (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references competitions(id) on delete cascade,
  name text not null,
  handicap numeric not null default 0
);
```

Update the `rounds` table definition:

```sql
create table rounds (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references competitions(id) on delete cascade,
  name text not null,
  format text not null default 'singles_stableford',
  "order" int not null default 0
);
```

Add RLS policies for the new `competitions` table:

```sql
alter table competitions enable row level security;
create policy "Public read" on competitions for select using (true);
create policy "Anon insert" on competitions for insert with check (true);
create policy "Anon update" on competitions for update using (true);
create policy "Anon delete" on competitions for delete using (true);
```

Remove the seed line `insert into course (name) values ('');` at the bottom — courses are now created per-competition.

- [ ] **Step 2: Create migration script for existing Supabase data**

Create `supabase/migration.sql`:

```sql
-- 1. Create competitions table
create table if not exists competitions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

-- 2. RLS for competitions
alter table competitions enable row level security;
create policy "Public read" on competitions for select using (true);
create policy "Anon insert" on competitions for insert with check (true);
create policy "Anon update" on competitions for update using (true);
create policy "Anon delete" on competitions for delete using (true);

-- 3. Insert default competition for existing data
insert into competitions (id, name, status)
values ('00000000-0000-0000-0000-000000000001', 'Competition 1', 'active');

-- 4. Add competition_id columns (nullable first)
alter table course add column if not exists competition_id uuid references competitions(id) on delete cascade;
alter table players add column if not exists competition_id uuid references competitions(id) on delete cascade;
alter table rounds add column if not exists competition_id uuid references competitions(id) on delete cascade;

-- 5. Backfill existing rows
update course set competition_id = '00000000-0000-0000-0000-000000000001' where competition_id is null;
update players set competition_id = '00000000-0000-0000-0000-000000000001' where competition_id is null;
update rounds set competition_id = '00000000-0000-0000-0000-000000000001' where competition_id is null;

-- 6. Set NOT NULL
alter table course alter column competition_id set not null;
alter table players alter column competition_id set not null;
alter table rounds alter column competition_id set not null;
```

- [ ] **Step 3: Commit**

```bash
git add supabase/schema.sql supabase/migration.sql
git commit -m "feat: add competitions table and migration script"
```

---

### Task 2: TypeScript Types

**Files:**
- Modify: `lib/types.ts`

- [ ] **Step 1: Add Competition type and update existing types**

Add the `Competition` type at the top of the file:

```typescript
export type Competition = {
  id: string;
  name: string;
  status: string;
  created_at: string;
};
```

Add `competition_id` to `Course`, `Player`, and `Round`:

```typescript
export type Course = {
  id: string;
  competition_id: string;
  name: string;
};

export type Player = {
  id: string;
  competition_id: string;
  name: string;
  handicap: number;
};

export type Round = {
  id: string;
  competition_id: string;
  name: string;
  format: string;
  order: number;
};
```

- [ ] **Step 2: Commit**

```bash
git add lib/types.ts
git commit -m "feat: add Competition type and competition_id to Course, Player, Round"
```

---

### Task 3: Competition Cookie Helper

**Files:**
- Create: `lib/competition-cookie.ts`

- [ ] **Step 1: Create the cookie helper**

```typescript
export const COMPETITION_COOKIE_NAME = "selected_competition";

export function getCompetitionId(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(
    new RegExp("(?:^|; )" + COMPETITION_COOKIE_NAME + "=([^;]*)")
  );
  return match ? decodeURIComponent(match[1]) : null;
}

export function setCompetitionId(id: string): void {
  document.cookie = `${COMPETITION_COOKIE_NAME}=${encodeURIComponent(id)}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
}
```

- [ ] **Step 2: Commit**

```bash
git add lib/competition-cookie.ts
git commit -m "feat: add competition cookie helper"
```

---

### Task 4: Competitions API Route

**Files:**
- Create: `app/api/admin/competitions/route.ts`

- [ ] **Step 1: Create the competitions CRUD API**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

export async function GET() {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("competitions")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const supabase = getSupabase();
  const { name } = await request.json();
  const { data, error } = await supabase
    .from("competitions")
    .insert({ name, status: "archived" })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function PUT(request: NextRequest) {
  const supabase = getSupabase();
  const { id, name, status } = await request.json();

  // If setting to active, archive all others first
  if (status === "active") {
    await supabase
      .from("competitions")
      .update({ status: "archived" })
      .neq("id", id);
  }

  const updates: Record<string, string> = {};
  if (name !== undefined) updates.name = name;
  if (status !== undefined) updates.status = status;

  const { data, error } = await supabase
    .from("competitions")
    .update(updates)
    .eq("id", id)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function DELETE(request: NextRequest) {
  const supabase = getSupabase();
  const { id } = await request.json();
  const { error } = await supabase.from("competitions").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
```

- [ ] **Step 2: Commit**

```bash
git add app/api/admin/competitions/route.ts
git commit -m "feat: add competitions CRUD API route"
```

---

### Task 5: Update Existing API Routes for Competition Scoping

**Files:**
- Modify: `app/api/admin/course/route.ts`
- Modify: `app/api/admin/holes/route.ts`
- Modify: `app/api/admin/players/route.ts`
- Modify: `app/api/admin/rounds/route.ts`

- [ ] **Step 1: Update course API**

Replace the entire `app/api/admin/course/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

export async function GET(request: NextRequest) {
  const supabase = getSupabase();
  const competitionId = request.nextUrl.searchParams.get("competition_id");
  if (!competitionId) return NextResponse.json({ error: "competition_id required" }, { status: 400 });

  const { data, error } = await supabase
    .from("course")
    .select("*")
    .eq("competition_id", competitionId)
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const supabase = getSupabase();
  const { competition_id, name } = await request.json();

  const { data: existing } = await supabase
    .from("course")
    .select("id")
    .eq("competition_id", competition_id)
    .maybeSingle();

  if (existing) {
    const { data, error } = await supabase
      .from("course")
      .update({ name })
      .eq("id", existing.id)
      .select()
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
  } else {
    const { data, error } = await supabase
      .from("course")
      .insert({ competition_id, name })
      .select()
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
  }
}
```

- [ ] **Step 2: Update holes API**

Replace the entire `app/api/admin/holes/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

export async function GET(request: NextRequest) {
  const supabase = getSupabase();
  const competitionId = request.nextUrl.searchParams.get("competition_id");
  if (!competitionId) return NextResponse.json({ error: "competition_id required" }, { status: 400 });

  const { data: course } = await supabase
    .from("course")
    .select("id")
    .eq("competition_id", competitionId)
    .maybeSingle();

  if (!course) return NextResponse.json([]);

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
  const { competition_id, holes } = await request.json();

  // Get or create course for this competition
  let { data: course } = await supabase
    .from("course")
    .select("id")
    .eq("competition_id", competition_id)
    .maybeSingle();

  if (!course) {
    const { data: newCourse, error: cErr } = await supabase
      .from("course")
      .insert({ competition_id, name: "" })
      .select()
      .single();
    if (cErr) return NextResponse.json({ error: cErr.message }, { status: 500 });
    course = newCourse;
  }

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

- [ ] **Step 3: Update players API**

Replace the entire `app/api/admin/players/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

export async function GET(request: NextRequest) {
  const supabase = getSupabase();
  const competitionId = request.nextUrl.searchParams.get("competition_id");
  if (!competitionId) return NextResponse.json({ error: "competition_id required" }, { status: 400 });

  const { data, error } = await supabase
    .from("players")
    .select("*")
    .eq("competition_id", competitionId)
    .order("name");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const supabase = getSupabase();
  const { competition_id, name, handicap } = await request.json();
  const { data, error } = await supabase
    .from("players")
    .insert({ competition_id, name, handicap })
    .select()
    .single();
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

- [ ] **Step 4: Update rounds API**

Replace the entire `app/api/admin/rounds/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

export async function GET(request: NextRequest) {
  const supabase = getSupabase();
  const competitionId = request.nextUrl.searchParams.get("competition_id");
  if (!competitionId) return NextResponse.json({ error: "competition_id required" }, { status: 400 });

  const { data, error } = await supabase
    .from("rounds")
    .select("*")
    .eq("competition_id", competitionId)
    .order("order");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const supabase = getSupabase();
  const { competition_id, name, format, order } = await request.json();
  const { data, error } = await supabase
    .from("rounds")
    .insert({ competition_id, name, format, order })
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

- [ ] **Step 5: Commit**

```bash
git add app/api/admin/course/route.ts app/api/admin/holes/route.ts app/api/admin/players/route.ts app/api/admin/rounds/route.ts
git commit -m "feat: scope course, holes, players, rounds APIs by competition_id"
```

---

### Task 6: Competition Switcher in Admin Layout

**Files:**
- Modify: `app/admin/layout.tsx`

- [ ] **Step 1: Add competition switcher to the admin nav**

Replace the entire `app/admin/layout.tsx`:

```tsx
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import type { Competition } from "@/lib/types";
import { getCompetitionId, setCompetitionId } from "@/lib/competition-cookie";

const navItems = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/competitions", label: "Competitions" },
  { href: "/admin/course", label: "Course" },
  { href: "/admin/players", label: "Players" },
  { href: "/admin/rounds", label: "Rounds" },
  { href: "/admin/scores", label: "Scores" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/competitions")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setCompetitions(data);
          const cookieId = getCompetitionId();
          const match = data.find((c: Competition) => c.id === cookieId);
          if (match) {
            setSelectedId(match.id);
          } else if (data.length > 0) {
            setSelectedId(data[0].id);
            setCompetitionId(data[0].id);
          }
        }
      });
  }, []);

  function handleSwitch(id: string) {
    setSelectedId(id);
    setCompetitionId(id);
    router.refresh();
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-gradient-to-r from-emerald-800 to-emerald-600 text-white px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4 overflow-x-auto">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-sm font-medium whitespace-nowrap hover:text-emerald-200"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-3 ml-4">
            {competitions.length > 0 && (
              <select
                value={selectedId || ""}
                onChange={(e) => handleSwitch(e.target.value)}
                className="text-sm bg-emerald-900/50 border border-emerald-500/30 rounded-lg px-2 py-1 text-white"
              >
                {competitions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
            <button
              onClick={handleLogout}
              className="text-sm font-medium whitespace-nowrap hover:text-emerald-200"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>
      <main className="max-w-4xl mx-auto px-4 py-6">{children}</main>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add app/admin/layout.tsx
git commit -m "feat: add competition switcher to admin nav"
```

---

### Task 7: Competitions Admin Page

**Files:**
- Create: `app/admin/competitions/page.tsx`

- [ ] **Step 1: Create the competitions management page**

```tsx
"use client";

import { useState, useEffect } from "react";
import type { Competition } from "@/lib/types";
import { setCompetitionId } from "@/lib/competition-cookie";

export default function CompetitionsPage() {
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [name, setName] = useState("");

  async function loadCompetitions() {
    const res = await fetch("/api/admin/competitions");
    const data = await res.json();
    if (Array.isArray(data)) setCompetitions(data);
  }

  useEffect(() => {
    loadCompetitions();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await fetch("/api/admin/competitions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim() }),
    });
    setName("");
    loadCompetitions();
  }

  async function handleSetActive(id: string) {
    await fetch("/api/admin/competitions", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "active" }),
    });
    setCompetitionId(id);
    loadCompetitions();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this competition and ALL its data (course, players, rounds, scores)?")) return;
    await fetch("/api/admin/competitions", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    loadCompetitions();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Competitions</h1>

      <form onSubmit={handleCreate} className="flex gap-2 mb-6">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Competition name (e.g. Lads Golf Trip 2026)"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700"
        >
          Create
        </button>
      </form>

      <ul className="space-y-2">
        {competitions.map((comp) => (
          <li key={comp.id} className="flex items-center gap-3 bg-white p-4 rounded-lg shadow-sm">
            <span className="flex-1 text-gray-900 font-medium">{comp.name}</span>
            <span
              className={`text-xs font-semibold px-2 py-1 rounded-full ${
                comp.status === "active"
                  ? "bg-green-100 text-green-700"
                  : "bg-gray-100 text-gray-500"
              }`}
            >
              {comp.status}
            </span>
            {comp.status !== "active" && (
              <button
                onClick={() => handleSetActive(comp.id)}
                className="text-sm text-blue-600 font-medium"
              >
                Set Active
              </button>
            )}
            <button
              onClick={() => handleDelete(comp.id)}
              className="text-sm text-red-600"
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add app/admin/competitions/page.tsx
git commit -m "feat: add competitions admin page"
```

---

### Task 8: Update Admin Dashboard

**Files:**
- Modify: `app/admin/page.tsx`

- [ ] **Step 1: Add Competitions card to dashboard**

Replace the `sections` array in `app/admin/page.tsx`:

```typescript
const sections = [
  { href: "/admin/competitions", title: "Competitions", description: "Create and manage competitions", icon: "🏆" },
  { href: "/admin/course", title: "Course", description: "Set course name and hole details", icon: "⛳" },
  { href: "/admin/players", title: "Players", description: "Add and manage players", icon: "👥" },
  { href: "/admin/rounds", title: "Rounds", description: "Create rounds and set up pairings", icon: "📋" },
  { href: "/admin/scores", title: "Scores", description: "Enter stableford scores per round", icon: "📊" },
];
```

- [ ] **Step 2: Commit**

```bash
git add app/admin/page.tsx
git commit -m "feat: add Competitions card to admin dashboard"
```

---

### Task 9: Update Admin Pages to Use Competition Scoping

**Files:**
- Modify: `app/admin/course/page.tsx`
- Modify: `app/admin/players/page.tsx`
- Modify: `app/admin/rounds/page.tsx`
- Modify: `app/admin/scores/page.tsx`

- [ ] **Step 1: Update course page**

In `app/admin/course/page.tsx`, add the cookie import and read the competition ID. Update the `useEffect` and `handleSave` to pass `competition_id`.

Add import at top:

```typescript
import { getCompetitionId } from "@/lib/competition-cookie";
```

Replace the `useEffect` block:

```typescript
useEffect(() => {
  const compId = getCompetitionId();
  if (!compId) return;

  fetch(`/api/admin/course?competition_id=${compId}`)
    .then((r) => r.json())
    .then((data) => {
      if (data?.name) setCourseName(data.name);
    });

  fetch(`/api/admin/holes?competition_id=${compId}`)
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
```

Replace the `handleSave` function:

```typescript
async function handleSave() {
  const compId = getCompetitionId();
  if (!compId) return;
  setSaving(true);
  setMessage("");

  await fetch("/api/admin/course", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ competition_id: compId, name: courseName }),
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
    body: JSON.stringify({ competition_id: compId, holes: holesPayload }),
  });

  setSaving(false);
  setMessage(res.ok ? "Saved!" : "Error saving");
}
```

- [ ] **Step 2: Update players page**

In `app/admin/players/page.tsx`, add the cookie import and pass `competition_id` to all API calls.

Add import at top:

```typescript
import { getCompetitionId } from "@/lib/competition-cookie";
```

Replace the `loadPlayers` function:

```typescript
async function loadPlayers() {
  const compId = getCompetitionId();
  if (!compId) return;
  const res = await fetch(`/api/admin/players?competition_id=${compId}`);
  const data = await res.json();
  if (Array.isArray(data)) setPlayers(data);
}
```

Replace the `handleAdd` function body (inside the if check):

```typescript
async function handleAdd(e: React.FormEvent) {
  e.preventDefault();
  if (!name.trim()) return;
  const compId = getCompetitionId();
  if (!compId) return;
  await fetch("/api/admin/players", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ competition_id: compId, name: name.trim(), handicap: parseFloat(handicap) || 0 }),
  });
  setName("");
  setHandicap("");
  loadPlayers();
}
```

The `handleUpdate` and `handleDelete` functions don't need `competition_id` since they operate on an existing player ID.

- [ ] **Step 3: Update rounds page**

In `app/admin/rounds/page.tsx`, add the cookie import and pass `competition_id` to API calls.

Add import at top:

```typescript
import { getCompetitionId } from "@/lib/competition-cookie";
```

Replace the `loadRounds` function:

```typescript
async function loadRounds() {
  const compId = getCompetitionId();
  if (!compId) return;
  const res = await fetch(`/api/admin/rounds?competition_id=${compId}`);
  const data = await res.json();
  if (Array.isArray(data)) setRounds(data);
}
```

Replace the `loadPlayers` function:

```typescript
async function loadPlayers() {
  const compId = getCompetitionId();
  if (!compId) return;
  const res = await fetch(`/api/admin/players?competition_id=${compId}`);
  const data = await res.json();
  if (Array.isArray(data)) setPlayers(data);
}
```

Replace the `handleAddRound` function:

```typescript
async function handleAddRound(e: React.FormEvent) {
  e.preventDefault();
  if (!roundName.trim()) return;
  const compId = getCompetitionId();
  if (!compId) return;
  await fetch("/api/admin/rounds", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      competition_id: compId,
      name: roundName.trim(),
      format: roundFormat,
      order: rounds.length,
    }),
  });
  setRoundName("");
  loadRounds();
}
```

The `handleDeleteRound`, `handleAddPairing`, and `handleDeletePairing` functions don't need changes since they operate on existing IDs.

- [ ] **Step 4: Update scores page**

In `app/admin/scores/page.tsx`, add the cookie import and pass `competition_id` when fetching rounds and players.

Add import at top:

```typescript
import { getCompetitionId } from "@/lib/competition-cookie";
```

Replace the first `useEffect`:

```typescript
useEffect(() => {
  const compId = getCompetitionId();
  if (!compId) return;
  fetch(`/api/admin/rounds?competition_id=${compId}`).then((r) => r.json()).then((d) => {
    if (Array.isArray(d)) setRounds(d);
  });
  fetch(`/api/admin/players?competition_id=${compId}`).then((r) => r.json()).then((d) => {
    if (Array.isArray(d)) setPlayers(d);
  });
}, []);
```

The score fetching and saving don't need changes since they use `round_id` and `player_id` which are already scoped.

- [ ] **Step 5: Commit**

```bash
git add app/admin/course/page.tsx app/admin/players/page.tsx app/admin/rounds/page.tsx app/admin/scores/page.tsx
git commit -m "feat: scope all admin pages by selected competition"
```

---

### Task 10: Update Public Homepage

**Files:**
- Modify: `app/page.tsx`

- [ ] **Step 1: Update getData to scope by active competition**

Replace the `getData` function in `app/page.tsx`:

```typescript
async function getData() {
  const supabase = getSupabase();

  // Find the active competition
  const { data: competition } = await supabase
    .from("competitions")
    .select("*")
    .eq("status", "active")
    .maybeSingle();

  if (!competition) {
    return { competition: null, course: null, players: [], rounds: [], pairings: [], pairingPlayers: [], scores: [] };
  }

  const { data: course } = await supabase
    .from("course")
    .select("*")
    .eq("competition_id", competition.id)
    .maybeSingle();

  const [
    { data: players },
    { data: rounds },
    { data: scores },
  ] = await Promise.all([
    supabase.from("players").select("*").eq("competition_id", competition.id).order("name"),
    supabase.from("rounds").select("*").eq("competition_id", competition.id).order("order"),
    supabase.from("scores").select("*").order("hole_number"),
  ]);

  // Filter scores to only include players/rounds from this competition
  const playerIds = (players || []).map((p: Player) => p.id);
  const roundIds = (rounds || []).map((r: Round) => r.id);
  const filteredScores = (scores || []).filter(
    (s: Score) => playerIds.includes(s.player_id) && roundIds.includes(s.round_id)
  );

  // Get pairings for these rounds
  let allPairings: PairingRow[] = [];
  let allPairingPlayers: PairingPlayerRow[] = [];
  if (roundIds.length > 0) {
    const { data: pairings } = await supabase
      .from("pairings")
      .select("*")
      .in("round_id", roundIds)
      .order("group_number");
    allPairings = (pairings || []) as PairingRow[];

    if (allPairings.length > 0) {
      const pairingIds = allPairings.map((p) => p.id);
      const { data: pp } = await supabase
        .from("pairing_players")
        .select("*")
        .in("pairing_id", pairingIds);
      allPairingPlayers = (pp || []) as PairingPlayerRow[];
    }
  }

  return {
    competition,
    course,
    players: (players || []) as Player[],
    rounds: (rounds || []) as Round[],
    pairings: allPairings,
    pairingPlayers: allPairingPlayers,
    scores: filteredScores as Score[],
  };
}
```

- [ ] **Step 2: Update the component to use competition name and handle no-active-competition state**

Add `Competition` to the type import:

```typescript
import type { Round, Player, Score, Competition } from "@/lib/types";
```

Update the component to destructure `competition` and handle the empty state:

```tsx
export default async function HomePage() {
  const { competition, course, players, rounds, pairings, pairingPlayers, scores } = await getData();

  if (!competition) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-emerald-800 via-emerald-700 to-emerald-600 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white">No Active Competition</h1>
          <p className="text-white/60 mt-2">Check back soon.</p>
        </div>
      </div>
    );
  }

  // ... rest of component unchanged, but update the header:
```

Update the header section to show competition name:

```tsx
<div className="text-center pt-2 pb-2 space-y-1">
  <p className="text-xs font-semibold uppercase tracking-widest text-white/55">
    {competition.name}
  </p>
  <h1 className="text-3xl font-extrabold text-white">
    {course?.name || "Golf Comp"}
  </h1>
</div>
```

Remove the duplicate `<p>` line that currently shows `{course?.name || ""}` below the `<h1>`.

- [ ] **Step 3: Commit**

```bash
git add app/page.tsx
git commit -m "feat: scope public homepage by active competition"
```

---

### Task 11: Run Migration on Supabase

- [ ] **Step 1: Run the migration**

Run `supabase/migration.sql` against your Supabase database. This can be done via the Supabase SQL Editor in the dashboard:

1. Open Supabase Dashboard → SQL Editor
2. Paste the contents of `supabase/migration.sql`
3. Run the query

- [ ] **Step 2: Verify the migration**

Check that:
- The `competitions` table exists with one row ("Competition 1", status "active")
- The `course`, `players`, and `rounds` tables all have a `competition_id` column
- All existing rows have `competition_id` set to `00000000-0000-0000-0000-000000000001`

---

### Task 12: Manual Testing

- [ ] **Step 1: Start the dev server**

```bash
npm run dev
```

- [ ] **Step 2: Test the competitions page**

1. Navigate to `/admin/competitions`
2. Verify "Competition 1" appears with "active" status
3. Create a new competition "Test Comp 2"
4. Verify it appears with "archived" status
5. Click "Set Active" on "Test Comp 2"
6. Verify "Competition 1" becomes "archived" and "Test Comp 2" becomes "active"

- [ ] **Step 3: Test the competition switcher**

1. Check the dropdown in the nav bar shows both competitions
2. Switch between them
3. Navigate to Course, Players, Rounds, Scores — verify data is scoped (Competition 1 has existing data, Test Comp 2 is empty)

- [ ] **Step 4: Test the public homepage**

1. Navigate to `/`
2. Verify it shows the active competition's data
3. Switch active competition in admin and refresh the public page — verify it updates

- [ ] **Step 5: Test creating data in a new competition**

1. Select "Test Comp 2" in the switcher
2. Set a course name and holes
3. Add players
4. Create rounds and pairings
5. Enter scores
6. Verify leaderboard shows correctly on the public page when Test Comp 2 is active

- [ ] **Step 6: Clean up test data**

Delete "Test Comp 2" from the competitions page to clean up.
