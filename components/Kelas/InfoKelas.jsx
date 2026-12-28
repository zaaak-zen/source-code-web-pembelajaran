import { createSupabaseServerClient } from "@/lib/supabase/server";
import s from "./InfoKelas.module.css";

// Lencana dihitung otomatis dari data, jadi guru tidak perlu membagikannya.
// Urutan = peringkat peran; yang paling atas menentukan warna nama.
const PERAN = {
  juara: { nama: "Juara game", warna: "#b48cff", teks: "Skor game tertinggi di kelas",
    ikon: "M0 1h1v2h1v1h1V1h2v3h1V3h1V1h1v6H0z" },
  sempurna: { nama: "Nilai sempurna", warna: "#ffd23f", teks: "Pernah benar semua di kuis",
    ikon: "M3 0h2v3h3v2H6v3H5V6H3v2H2V5H0V3h3z" },
  hadir: { nama: "Rajin hadir", warna: "#4ee08a", teks: "Hadir 5 kali atau lebih",
    ikon: "M6 1h2v2H7v1H6v1H5v1H4v1H2V6H1V5H0V3h2v1h2V3h1V2h1z" },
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
      lencana: [juara === x.nama && "juara", sempurna.has(x.nama) && "sempurna", jumlah.get(x.id) >= 5 && "hadir"].filter(Boolean),
    })),
  };
}

export default async function InfoKelas({ kelas }) {
  const { pengumuman, anggota } = await ambil(kelas);
  return (
    <section className="content-section" aria-label="Info kelas" style={{ paddingBottom: 0 }}>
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
                <span className={s.avatar} style={{ "--warna": PERAN[a.lencana[0]]?.warna }} aria-hidden="true">{a.nama.charAt(0)}</span>
                <div>
                  <span className={s.nama}>{a.nama}</span>
                  <span className={s.daftarPeran}>
                    {a.lencana.map((kunci) => (
                      <span key={kunci} className={s.peran} title={PERAN[kunci].teks}>
                        <svg viewBox="0 0 8 8" shapeRendering="crispEdges" style={{ "--warna": PERAN[kunci].warna }} aria-hidden="true">
                          <path d={PERAN[kunci].ikon} fill="currentColor" />
                        </svg>
                        {PERAN[kunci].nama}
                      </span>
                    ))}
                    {!a.lencana.length && <span className={s.kosong}>Belum punya peran</span>}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </section>
  );
}
