import { createSupabaseServerClient } from "@/lib/supabase/server";
import s from "./InfoKelas.module.css";

// Lencana dihitung otomatis dari data, jadi guru tidak perlu membagikannya.
const LENCANA = {
  hadir: ["✓", "#23a55a", "Rajin hadir: hadir 5 kali atau lebih"],
  sempurna: ["★", "#e0a100", "Nilai sempurna: pernah benar semua di kuis"],
  juara: ["♛", "#5865f2", "Juara game: skor tertinggi di kelas"],
};

async function ambil(kelas) {
  const db = createSupabaseServerClient();
  if (!db) return { pengumuman: [], anggota: [] };
  const [p, siswa, kuis, game] = await Promise.all([
    db.from("pengumuman").select("id,isi,dibuat_pada").eq("kelas", kelas).order("dibuat_pada", { ascending: false }).limit(3),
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
  return {
    pengumuman: p.data ?? [],
    anggota: (siswa.data ?? []).map((x) => ({
      ...x,
      lencana: [jumlah.get(x.id) >= 5 && "hadir", sempurna.has(x.nama) && "sempurna", juara === x.nama && "juara"].filter(Boolean),
    })),
  };
}

export default async function InfoKelas({ kelas }) {
  const { pengumuman, anggota } = await ambil(kelas);
  return (
    <section className="content-section" aria-label="Info kelas">
      <div className="container">
        {pengumuman.length > 0 && (
          <>
            <h2 className="sectionTitle">Pengumuman</h2>
            {pengumuman.map((p) => (
              <div key={p.id} className="card" style={{ marginBottom: 12 }}>
                <p style={{ whiteSpace: "pre-wrap" }}>{p.isi}</p>
                <small>{new Date(p.dibuat_pada).toLocaleDateString("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" })}</small>
              </div>
            ))}
          </>
        )}
        <details>
          <summary>Anggota kelas ({anggota.length})</summary>
          <ul className={s.anggota}>
            {anggota.map((a) => (
              <li key={a.id}>
                <span>{a.nama}</span>
                {a.lencana.map((kunci) => {
                  const [ikon, warna, teks] = LENCANA[kunci];
                  return (
                    <span key={kunci} className={s.bungkus}>
                      <button type="button" className={s.lencana} style={{ "--warna": warna }} aria-label={teks}>{ikon}</button>
                      <span className={s.tip} aria-hidden="true">{teks}</span>
                    </span>
                  );
                })}
              </li>
            ))}
          </ul>
        </details>
      </div>
    </section>
  );
}
