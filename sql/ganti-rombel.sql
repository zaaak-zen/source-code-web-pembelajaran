-- Jalankan sekali di Supabase > SQL Editor (setelah kelas-rombel.sql).
create or replace function public.ganti_rombel(lama text, baru text)
returns void language plpgsql as $$
declare t record;
begin
  if baru !~ '^10-[a-z]$' or not exists (select 1 from public.rombel where slug = lama) then
    raise exception 'Kelas tidak sah';
  end if;
  if exists (select 1 from public.rombel where slug = baru)
     or exists (select 1 from public.siswa where kelas = baru) then
    raise exception 'Kelas tujuan sudah dipakai';
  end if;
  update public.rombel set slug = baru where slug = lama;
  -- Semua tabel yang punya kolom "kelas" ikut dipindahkan.
  for t in
    select c.table_name from information_schema.columns c
    join information_schema.tables b using (table_schema, table_name)
    where c.table_schema = 'public' and c.column_name = 'kelas' and b.table_type = 'BASE TABLE'
  loop
    execute format('update public.%I set kelas = $1 where kelas = $2', t.table_name) using baru, lama;
  end loop;
end $$;
revoke execute on function public.ganti_rombel(text, text) from public, anon, authenticated;
grant execute on function public.ganti_rombel(text, text) to service_role;
