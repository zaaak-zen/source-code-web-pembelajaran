-- Jalankan sekali di Supabase > SQL Editor.
create table if not exists public.rombel (
  slug text primary key check (slug ~ '^[0-9]+-[a-z]$')
);
alter table public.rombel enable row level security;
insert into public.rombel (slug) values ('10-a'), ('10-b'), ('10-c') on conflict do nothing;

-- OPSIONAL: pindahkan data lama "Kelas 10" ke 10 A.
-- Hapus tanda -- di depan baris berikut bila ingin dipakai.
-- update public.siswa set kelas = '10-a' where kelas = '10';
-- update public.kuis_hasil set kelas = '10-a' where kelas = '10';
-- update public.kode_riwayat set kelas = '10-a' where kelas = '10';
-- update public.game_skor set kelas = '10-a' where kelas = '10';

create table if not exists public.jawaban_soal (
  id bigint generated always as identity primary key,
  kelas text not null,
  materi text not null,
  pertanyaan text not null,
  benar boolean not null,
  dibuat_pada timestamptz not null default now()
);
alter table public.jawaban_soal enable row level security;
