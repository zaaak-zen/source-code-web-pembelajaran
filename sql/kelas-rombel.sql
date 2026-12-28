-- Jalankan sekali di Supabase > SQL Editor.
create table if not exists public.rombel (
  slug text primary key check (slug ~ '^[0-9]+-[a-z]$')
);
alter table public.rombel enable row level security;

-- OPSIONAL: pindahkan data lama "Kelas 10" ke 10 A.
-- Hapus tanda -- di depan baris berikut bila ingin dipakai.
-- update public.siswa set kelas = '10-a' where kelas = '10';
-- update public.kuis_hasil set kelas = '10-a' where kelas = '10';
-- update public.kode_riwayat set kelas = '10-a' where kelas = '10';
-- update public.game_skor set kelas = '10-a' where kelas = '10';
