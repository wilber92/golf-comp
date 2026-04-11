# Competition Scoping Design

## Summary

Add a top-level "Competition" entity so the app can manage multiple independent competitions (e.g., "Lads Golf Trip 2026", "Work Golf Day 2025"). Each competition is fully self-contained with its own course, players, rounds, pairings, and scores. The public leaderboard shows the active competition. Past competitions are archived and viewable in admin.

## Data Model

### New table: `competitions`

| Column     | Type         | Notes                                              |
|------------|--------------|----------------------------------------------------|
| id         | UUID         | Primary key, default `gen_random_uuid()`           |
| name       | text         | e.g., "Lads Golf Trip 2026"                        |
| status     | text         | `active` or `archived`. One active at a time.      |
| created_at | timestamptz  | Default `now()`                                    |

### Modified tables

Add `competition_id` (UUID, FK to `competitions.id`) to:

- **`course`** — each competition has its own course name. The current single-row assumption is removed; multiple course rows allowed, one per competition.
- **`players`** — each competition has its own independent player list with handicaps.
- **`rounds`** — each competition has its own rounds.

Tables that do NOT need a direct `competition_id`:

- **`holes`** — already scoped through `course_id` (which belongs to a competition).
- **`pairings`** — already scoped through `round_id` (which belongs to a competition).
- **`pairing_players`** — scoped through `pairings`.
- **`scores`** — scoped through `round_id` and `player_id` (both belong to a competition).

### Constraints

- Only one competition may have `status = 'active'` at any time. Enforced at the API layer: setting a competition to active archives all others.
- `competition_id` is NOT NULL on `course`, `players`, and `rounds` after migration.

## Migration Strategy

1. Create the `competitions` table.
2. Insert a default competition row ("Competition 1", `status = 'active'`).
3. Add `competition_id` column (nullable initially) to `course`, `players`, `rounds`.
4. Backfill all existing rows to point at the default competition.
5. Set `competition_id` to NOT NULL on all three tables.
6. Remove any single-row assumptions on the `course` table.

Existing data is preserved and becomes the first competition.

## Admin UI

### New page: `/admin/competitions`

- List all competitions (name, status, created date).
- Create new competition (name input).
- Set a competition as active (for the public page).
- Archive or delete competitions (delete cascades all related data).

### Competition switcher in admin nav

- Dropdown in the top navigation bar showing the currently selected competition.
- Switching updates a cookie that persists the selection across page navigations.
- All other admin pages read from this cookie to scope their data.

### Dashboard (`/admin`)

- Add a 5th card: "Competitions" linking to `/admin/competitions`.
- The existing 4 cards (Course, Players, Rounds, Scores) continue to work but are scoped to the selected competition.

### Existing admin pages (scoped by selected competition)

- **Course** (`/admin/course`) — shows/edits course for the selected competition.
- **Players** (`/admin/players`) — shows/edits players for the selected competition.
- **Rounds** (`/admin/rounds`) — shows/edits rounds for the selected competition.
- **Scores** (`/admin/scores`) — shows/edits scores for the selected competition.

No page logic changes beyond adding the `competition_id` filter to data fetches and mutations.

## API Changes

### New route: `/api/admin/competitions`

| Method | Purpose                                                                 |
|--------|-------------------------------------------------------------------------|
| GET    | List all competitions                                                   |
| POST   | Create a new competition                                                |
| PUT    | Update competition (name, status). Setting active archives all others.  |
| DELETE | Delete a competition and cascade all related data.                      |

### Existing routes — competition scoping

All existing admin API routes receive the selected competition ID (via query param or cookie) and filter accordingly:

- `/api/admin/course` — GET/POST scoped by `competition_id`.
- `/api/admin/holes` — GET/POST scoped through the course's `competition_id`.
- `/api/admin/players` — GET/POST/PUT/DELETE scoped by `competition_id`.
- `/api/admin/rounds` — GET/POST/PUT/DELETE scoped by `competition_id`.
- `/api/admin/pairings` — no direct change needed (scoped through rounds).
- `/api/admin/scores` — no direct change needed (scoped through rounds/players).

### Competition ID transport

- Stored in a cookie (`selected_competition`) set by the admin nav switcher.
- Admin pages read the cookie and pass `competition_id` as a query parameter in API requests.

## Public Page

- The public homepage (`/`) automatically shows the competition with `status = 'active'`.
- The competition name is displayed in the header.
- Leaderboard, pairings, and scores are all scoped to the active competition.
- If no competition is active, display a "No active competition" message.
- No public competition selector for now (may be added in the future).

## Scope Exclusions

- No shared player pool across competitions. Each competition has fully independent players.
- No public-facing competition browser. Only the active competition is shown publicly.
- No golf course search/external API integration.
