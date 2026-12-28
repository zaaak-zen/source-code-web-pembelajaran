/* Lencana/peran murid. Urutan = peringkat; yang pertama menentukan warna avatar. */
export const PERAN = {
  juara: { nama: "Juara game", warna: "#b48cff", teks: "Skor game tertinggi di kelas",
    ikon: "M0 1h1v2h1v1h1V1h2v3h1V3h1V1h1v6H0z" },
  sempurna: { nama: "Nilai sempurna", warna: "#ffd23f", teks: "Pernah benar semua di kuis",
    ikon: "M3 0h2v3h3v2H6v3H5V6H3v2H2V5H0V3h3z" },
  hadir: { nama: "Rajin hadir", warna: "#4ee08a", teks: "Hadir 5 kali atau lebih",
    ikon: "M6 1h2v2H7v1H6v1H5v1H4v1H2V6H1V5H0V3h2v1h2V3h1V2h1z" },
};

/** Murid satu kelas beserta lencananya. `db` = klien Supabase sisi server. */
export async function muridBerlencana(db, kelas) {
  const [siswa, kuis, game] = await Promise.all([
    db.from("siswa").select("id,nama").eq("kelas", kelas).order("nama"),
    db.from("kuis_hasil").select("nama,skor,total").eq("kelas", kelas).limit(1000),
    db.from("game_skor").select("nama,skor").eq("kelas", kelas).order("skor", { ascending: false }).limit(1),
  ]);
  const ids = (siswa.data ?? []).map((x) => x.id);
  const absen = ids.length
    ? await db.from("absensi").select("siswa_id").eq("status", "hadir").in("siswa_id", ids).limit(5000)
    : {};
  const jumlah = new Map();
  for (const a of absen.data ?? []) jumlah.set(a.siswa_id, (jumlah.get(a.siswa_id) ?? 0) + 1);
  const sempurna = new Set((kuis.data ?? []).filter((k) => k.skor === k.total).map((k) => k.nama));
  const juara = game.data?.[0]?.nama;
  return (siswa.data ?? []).map((x) => ({
    ...x,
    lencana: [juara === x.nama && "juara", sempurna.has(x.nama) && "sempurna", jumlah.get(x.id) >= 5 && "hadir"].filter(Boolean),
  }));
}
