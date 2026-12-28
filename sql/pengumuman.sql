-- Jalankan sekali di Supabase > SQL Editor.
create table if not exists public.pengumuman (
  id bigint generated always as identity primary key,
  kelas text not null,
  isi text not null check (length(btrim(isi)) between 1 and 500),
  dibuat_pada timestamptz not null default now()
);
alter table public.pengumuman enable row level security;
