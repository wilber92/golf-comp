-- Competitions
create table competitions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  status text not null default 'active',
  player_limit int not null default 16,
  created_at timestamptz not null default now()
);

-- Course
create table course (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references competitions(id) on delete cascade,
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
  competition_id uuid not null references competitions(id) on delete cascade,
  name text not null,
  handicap numeric not null default 0,
  draw_number int check (draw_number between 1 and 16)
);

-- Rounds
create table rounds (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references competitions(id) on delete cascade,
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
alter table competitions enable row level security;
alter table course enable row level security;
alter table holes enable row level security;
alter table players enable row level security;
alter table rounds enable row level security;
alter table pairings enable row level security;
alter table pairing_players enable row level security;
alter table scores enable row level security;

-- Public read access for all tables
create policy "Public read" on competitions for select using (true);
create policy "Public read" on course for select using (true);
create policy "Public read" on holes for select using (true);
create policy "Public read" on players for select using (true);
create policy "Public read" on rounds for select using (true);
create policy "Public read" on pairings for select using (true);
create policy "Public read" on pairing_players for select using (true);
create policy "Public read" on scores for select using (true);

-- Anon write access (admin auth handled at API layer, not DB layer)
create policy "Anon insert" on competitions for insert with check (true);
create policy "Anon update" on competitions for update using (true);
create policy "Anon delete" on competitions for delete using (true);
create policy "Anon insert" on course for insert with check (true);
create policy "Anon update" on course for update using (true);
create policy "Anon delete" on course for delete using (true);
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
