-- Photos table (Supabase Storage holds the actual files; this table holds metadata)
create table photos (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid references competitions(id) on delete cascade,
  storage_path text not null,
  public_url text not null,
  caption text,
  uploaded_by text,
  category text not null default 'general',
  created_at timestamptz not null default now()
);

-- Videos table (embed links only — no file storage)
create table videos (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid references competitions(id) on delete cascade,
  embed_url text not null,
  title text,
  uploaded_by text,
  created_at timestamptz not null default now()
);

alter table photos enable row level security;
alter table videos enable row level security;

create policy "Public read" on photos for select using (true);
create policy "Anon insert" on photos for insert with check (true);
create policy "Anon delete" on photos for delete using (true);

create policy "Public read" on videos for select using (true);
create policy "Anon insert" on videos for insert with check (true);
create policy "Anon delete" on videos for delete using (true);

-- Storage bucket: create a public bucket named "golf-photos" in the Supabase dashboard
-- Set max file size to 20 MB and allowed MIME types: image/jpeg, image/png, image/webp, image/heic
