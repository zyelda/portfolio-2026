-- Iterasi galeri + moderasi pesan.
-- Jalankan di Supabase SQL Editor, atau:
--   psql "$DATABASE_URL" -f supabase/migrations/0001_gallery_and_moderation.sql
--
-- Aman diulang: semua langkah memakai IF NOT EXISTS atau DROP POLICY IF EXISTS.

-- 1. Moderasi pesan -----------------------------------------------------------

alter table public.anonymous_messages
  add column if not exists is_hidden boolean not null default false;

create index if not exists anonymous_messages_is_hidden_idx
  on public.anonymous_messages (is_hidden, created_at desc);

alter table public.anonymous_messages enable row level security;

drop policy if exists "messages public read" on public.anonymous_messages;
create policy "messages public read"
  on public.anonymous_messages for select
  using (is_hidden = false);

drop policy if exists "messages admin read" on public.anonymous_messages;
create policy "messages admin read"
  on public.anonymous_messages for select
  to authenticated
  using (true);

drop policy if exists "messages admin update" on public.anonymous_messages;
create policy "messages admin update"
  on public.anonymous_messages for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "messages admin delete" on public.anonymous_messages;
create policy "messages admin delete"
  on public.anonymous_messages for delete
  to authenticated
  using (true);

-- 2. Galeri: lima baris tetap ------------------------------------------------

create table if not exists public.gallery_slots (
  slot         smallint primary key check (slot between 1 and 5),
  media_type   text not null check (media_type in ('image', 'video')),
  storage_path text not null,
  poster_path  text,
  description  text not null default ''
               check (char_length(description) <= 80),
  updated_at   timestamptz not null default now()
);

alter table public.gallery_slots enable row level security;

drop policy if exists "gallery public read" on public.gallery_slots;
create policy "gallery public read"
  on public.gallery_slots for select
  using (true);

drop policy if exists "gallery admin write" on public.gallery_slots;
create policy "gallery admin write"
  on public.gallery_slots for all
  to authenticated
  using (true)
  with check (true);

-- 3. Storage -----------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'gallery',
  'gallery',
  true,
  15728640,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'video/webm']
)
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Manifest cadangan dipakai selama tabel di atas belum ada.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-data', 'site-data', false, 1048576, array['application/json'])
on conflict (id) do update
  set public = false;

drop policy if exists "gallery objects public read" on storage.objects;
create policy "gallery objects public read"
  on storage.objects for select
  using (bucket_id = 'gallery');

drop policy if exists "gallery objects admin write" on storage.objects;
create policy "gallery objects admin write"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'gallery')
  with check (bucket_id = 'gallery');
