import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ambilSemuaMateri, petaJudulMateri } from "@/lib/materi/kelas";

/*
 * Ringkasan untuk guru (Server Component, dipakai di /guru):
 * materi terendah, siswa yang belum pernah mengerjakan kuis, serta rincian
 * per kelas dan per bab.
 */

// Dibaca per 1000 baris karena Supabase membatasi jumlah baris per permintaan.
async function ambilSemua(supabase, tabel, kolom) {
  const hasil = [];
  for (let awal = 0; awal < 20000; awal += 1000) {
    const { data, error } = await supabase
      .from(tabel)
      .select(kolom)
      .order("id")
      .range(awal, awal + 999);
    if (error) return null;
    hasil.push(...data);
    if (data.length < 1000) break;
  }
  return hasil;
}

const rata = (daftar) => {
  const sah = daftar.filter((b) => b.total > 0);
  if (!sah.length) return "-";
  return `${Math.round(sah.reduce((n, b) => n + (b.skor / b.total) * 100, 0) / sah.length)}%`;
};

const kunciNama = (kelas, nama) =>
  `${kelas}|${String(nama ?? "").normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase()}`;

export default async function Ringkasan() {
  const supabase = createSupabaseServerClient();
  if (!supabase) return null;

  const [siswa, hasil, judulMateri, semuaMateri] = await Promise.all([
    ambilSemua(supabase, "siswa", "id, nama, kelas"),
    ambilSemua(supabase, "kuis_hasil", "nama, kelas, materi, skor, total"),
    petaJudulMateri(),
    ambilSemuaMateri(),
  ]);

  if (!siswa || !hasil) {
    return (
      <section className="content-section">
        <div className="container">
          <p className="emptyState">Ringkasan belum bisa dimuat. Coba muat ulang halaman.</p>
        </div>
      </section>
    );
  }

  const sudah = new Set(hasil.map((b) => kunciNama(b.kelas, b.nama)));
  const belum = siswa
    .filter((s) => !sudah.has(kunciNama(s.kelas, s.nama)))
    .sort((a, b) => a.kelas.localeCompare(b.kelas) || a.nama.localeCompare(b.nama));

  const peta = new Map();
  for (const b of hasil) {
    if (!(b.total > 0)) continue;
    const kunci = `${b.kelas}|${b.materi}`;
    const e = peta.get(kunci) ?? { kunci, kelas: b.kelas, materi: b.materi, jumlah: 0, persen: 0 };
    e.jumlah += 1;
    e.persen += (b.skor / b.total) * 100;
    peta.set(kunci, e);
  }
  const terendah = [...peta.values()]
    .sort((a, b) => a.persen / a.jumlah - b.persen / b.jumlah)
    .slice(0, 3);

  // Per kelas (rombel) dan per bab. Bab yang punya kuis tetap tampil walau belum dikerjakan.
  const perKelas = [...new Set(siswa.map((s) => s.kelas))].sort().map((kelas) => {
    const anggota = siswa.filter((s) => s.kelas === kelas);
    const nilai = hasil.filter((b) => b.kelas === kelas);
    const bab = (semuaMateri ?? [])
      .filter((m) => m.kelas === kelas.split("-")[0] && m.kuis?.jumlahSoal > 0)
      .map((m) => {
        const nilaiBab = nilai.filter((b) => b.materi === m.slug);
        const selesai = new Set(nilaiBab.map((b) => kunciNama(b.kelas, b.nama)));
        const belumBab = anggota
          .filter((s) => !selesai.has(kunciNama(s.kelas, s.nama)))
          .map((s) => s.nama)
          .sort((a, b) => a.localeCompare(b));
        return { slug: m.slug, judul: m.judul, belum: belumBab, rata: rata(nilaiBab) };
      });
    const sudahKelas = anggota.filter((s) => sudah.has(kunciNama(s.kelas, s.nama))).length;
    return { kelas, jumlah: anggota.length, sudah: sudahKelas, rata: rata(nilai), bab };
  });

  return (
    <section className="content-section" aria-label="Ringkasan">
      <div className="container">
        <h2 className="dashSectionTitle">Per kelas</h2>
        {perKelas.length ? (
          <div className="dashboardTableWrapper">
            <table className="dashboardTable">
              <thead>
                <tr>
                  <th scope="col">Kelas</th>
                  <th scope="col">Siswa</th>
                  <th scope="col">Pernah mengerjakan</th>
                  <th scope="col">Belum</th>
                  <th scope="col">Rata-rata</th>
                </tr>
              </thead>
              <tbody>
                {perKelas.map((k) => (
                  <tr key={k.kelas}>
                    <th scope="row">{k.kelas.toUpperCase()}</th>
                    <td>{k.jumlah}</td>
                    <td>{k.sudah}</td>
                    <td>{k.jumlah - k.sudah}</td>
                    <td>{k.rata}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="emptyState">Belum ada data siswa.</p>
        )}

        <h2 className="dashSectionTitle">Per bab</h2>
        {perKelas.map((k) => (
          <details key={k.kelas}>
            <summary>Kelas {k.kelas.toUpperCase()}</summary>
            {k.bab.length ? (
              <div className="dashboardTableWrapper">
                <table className="dashboardTable">
                  <thead>
                    <tr>
                      <th scope="col">Bab</th>
                      <th scope="col">Sudah</th>
                      <th scope="col">Rata-rata</th>
                      <th scope="col">Belum mengerjakan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {k.bab.map((b) => (
                      <tr key={b.slug}>
                        <th scope="row">{b.judul}</th>
                        <td>
                          {k.jumlah - b.belum.length} dari {k.jumlah}
                        </td>
                        <td>{b.rata}</td>
                        <td>
                          {b.belum.length ? (
                            <details>
                              <summary>{b.belum.length} siswa</summary>
                              {b.belum.join(", ")}
                            </details>
                          ) : (
                            "Tidak ada"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="emptyState">Belum ada bab yang punya kuis.</p>
            )}
          </details>
        ))}

        <h2 className="dashSectionTitle">Materi dengan nilai terendah</h2>
        {terendah.length ? (
          <div className="dashboardTableWrapper">
            <table className="dashboardTable">
              <thead>
                <tr>
                  <th scope="col">Materi</th>
                  <th scope="col">Kelas</th>
                  <th scope="col">Rata-rata</th>
                </tr>
              </thead>
              <tbody>
                {terendah.map((e) => (
                  <tr key={e.kunci}>
                    <td>{judulMateri.get(`${e.kelas.split("-")[0]}|${e.materi}`) ?? e.materi}</td>
                    <td>{e.kelas.toUpperCase()}</td>
                    <td>{Math.round(e.persen / e.jumlah)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="emptyState">Belum ada hasil kuis.</p>
        )}

        <h2 className="dashSectionTitle">Belum pernah mengerjakan kuis ({belum.length})</h2>
        {belum.length ? (
          <details>
            <summary>Lihat nama siswa</summary>
            <ul>
              {belum.map((s) => (
                <li key={s.id}>
                  {s.nama} ({s.kelas.toUpperCase()})
                </li>
              ))}
            </ul>
          </details>
        ) : (
          <p className="emptyState">
            {siswa.length ? "Semua siswa sudah pernah mengerjakan." : "Belum ada data siswa."}
          </p>
        )}
      </div>
    </section>
  );
}
