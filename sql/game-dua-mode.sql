alter table public.game_ruang drop constraint game_ruang_pkey;
alter table public.game_ruang add primary key (kelas, mode);
