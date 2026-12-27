-- Jalankan sekali di Supabase > SQL Editor.
alter table public.game_ruang add column if not exists kode text not null default '';
alter table public.game_ruang drop constraint if exists game_ruang_pkey;
alter table public.game_ruang add primary key (kelas, mode, kode);
create table if not exists public.game_skor (
  ruang_id uuid not null,
  kelas text not null,
  nama text not null,
  skor int not null default 0,
  dibuat_pada timestamptz not null default now(),
  primary key (ruang_id, nama)
);
-- Untuk yang sudah menjalankan versi sebelumnya.
alter table public.game_skor add column if not exists dibuat_pada timestamptz not null default now();
alter table public.game_skor enable row level security;
