create table if not exists public.game_ruang (
  kelas text not null,
  id uuid not null default gen_random_uuid(),
  mode text not null check (mode in ('duel','bos')),
  soal jsonb not null,
  nomor int not null default -1,
  mulai_pada timestamptz,
  primary key (kelas, mode)
);
create table if not exists public.game_jawab (
  ruang_id uuid not null,
  nama text not null,
  nomor int not null,
  benar boolean not null default false,
  poin int not null default 0,
  primary key (ruang_id, nama, nomor)
);
alter table public.game_ruang enable row level security;
alter table public.game_jawab enable row level security;
