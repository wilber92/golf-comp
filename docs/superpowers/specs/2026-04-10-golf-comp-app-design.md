# Golf Comp Companion App — Design Spec

## Overview

A web app for hosting an annual 16-player golf competition. Players access a shared URL (distributed via WhatsApp) to view pairings and a live leaderboard. The host manages everything — scores, pairings, course details — through a password-protected admin interface.

## Tech Stack

- **Next.js 14+ (App Router)** — framework, routing, API routes
- **Tailwind CSS** — mobile-first styling
- **Supabase** — hosted Postgres database via JS client
- **Vercel** — deployment (free tier, auto-deploys from GitHub)

## Competition Format

- 16 players
- Multiple rounds per comp (e.g. "Singles AM", "Pairs PM")
- All scoring is stableford — the host enters stableford points per hole per player
- Pairs rounds are labelled as such but scoring is identical: each player gets their own points entered individually
- No automatic best-ball calculation

## Data Model

### `course`
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| name | text | Course name |

### `holes`
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| course_id | uuid | FK → course |
| hole_number | int | 1-18 |
| par | int | |
| stroke_index | int | |
| yardage | int | Optional |

Course/hole details are optional — entered by the host when ready, or not at all.

### `players`
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| name | text | Player name |
| handicap | numeric | |

### `rounds`
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| name | text | e.g. "Singles AM", "Pairs PM" |
| format | text | Label only — `singles_stableford` or `pairs_stableford` |
| order | int | Sequence for display and comp total calculation |

### `pairings`
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| round_id | uuid | FK → rounds |
| group_number | int | |
| tee_time | text | Optional, e.g. "08:30" |

### `pairing_players`
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| pairing_id | uuid | FK → pairings |
| player_id | uuid | FK → players |

### `scores`
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| round_id | uuid | FK → rounds |
| player_id | uuid | FK → players |
| hole_number | int | 1-18 |
| stableford_points | int | Entered by host |

## Scoring & Totals

- Host enters stableford points per hole per player
- Displayed totals:
  - **Front 9:** sum of holes 1-9
  - **Back 9:** sum of holes 10-18
  - **Round total:** front 9 + back 9
  - **Comp total:** sum of all round totals across every round
- Leaderboard sorted by comp total, highest first

## Pages

### Public — `/`

Single page, mobile-optimised, with sections:

**Header:** comp name/branding

**Pairings:** for each round, show round name, groups with player names, and tee times (if set)

**Leaderboard:** table showing:
- Player name
- Per round: front 9 | back 9 | round total
- Comp total
- Sorted by comp total descending

Players refresh the page to see updated scores. No real-time/websockets needed.

### Admin — `/admin`

Password gate: checked against `ADMIN_PASSWORD` environment variable, stored in a session cookie.

**`/admin` — Dashboard**
Links to all admin pages.

**`/admin/course`**
- Set course name
- Enter hole details (par, stroke index, yardage) per hole

**`/admin/players`**
- Add, edit, remove players (name, handicap)

**`/admin/rounds`**
- Create/edit rounds (name, format label, display order)
- Set up pairings: assign players to groups, optionally set tee times

**`/admin/scores`**
- Select a round, then a player or group
- Grid of holes 1-18, enter stableford points per hole
- Running front 9 / back 9 / total shown as scores are entered
- Save immediately updates the public leaderboard

## Authentication

- No user accounts
- Single admin password stored as `ADMIN_PASSWORD` env var on Vercel
- Checked on login, session stored in a cookie
- Players access the public page with no authentication

## Deployment

- Code in a GitHub repo
- Vercel connected to the repo — pushes to main auto-deploy
- Supabase project created separately, connection string stored as env var
- Free tier covers everything for 16 players
