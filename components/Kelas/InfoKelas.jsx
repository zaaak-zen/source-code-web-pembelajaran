import { muridBerlencana, PERAN } from "@/lib/kelas/peran";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import s from "./InfoKelas.module.css";

// Lencana dihitung otomatis dari data, jadi guru tidak perlu membagikannya.
async function ambil(kelas) {
  const db = createSupabaseServerClient();
  if (!db) return { pengumuman: [], anggota: [] };
  const [p, anggota] = await Promise.all([
    db.from("pengumuman").select("id,isi,dibuat_pada").eq("kelas", kelas).order("dibuat_pada", { ascending: false }).limit(3),
    muridBerlencana(db, kelas),
  ]);
  return { pengumuman: p.data ?? [], anggota };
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
