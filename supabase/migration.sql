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
