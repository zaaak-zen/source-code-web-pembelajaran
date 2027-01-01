import { daftarRombel } from "@/lib/kelas/daftar";
import { getKelasBySlug } from "@/config/education";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { punyaAkses } from "@/lib/guru/akses";
import { petaJudulMateri } from "@/lib/materi/kelas";
import {
  IconArrowLeft,
  IconClipboard,
  IconDashboard,
  IconTarget,
} from "@/components/Icons/Icons";

/*
 * Rekap nilai kuis (/guru/nilai)
 *
 * Tanggung jawab: menampilkan statistik agregat hasil kuis per kelas dan
 * per materi dari tabel `kuis_hasil`.
 *
 * Catatan:
 * - Tidak ada akun siswa, sehingga rekap tidak menampilkan identitas.
 *   Satu baris = satu pengerjaan, bukan satu siswa.
 * - Persentase (`skor / total`) dipakai, bukan skor mentah, karena jumlah
 *   soal antar materi bisa berbeda.
 * - Database hanya dibaca dari server memakai service role key.
 */

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Rekap nilai",
};

// Batas baris yang dibaca untuk agregasi. Skala sekolah jauh di bawah angka
// ini; batas ini hanya mencegah satu permintaan membaca tabel tanpa henti.
const BATAS_BARIS = 5000;


function labelKelas(slug) {
  return getKelasBySlug("smk", slug)?.nama ?? `Kelas ${slug}`;
}

/*
 * Semester ditulis "2026-1" (ganjil: Juli-Desember 2026) atau "2026-2"
 * (genap: Januari-Juni 2027). Angka tahun = tahun awal ajaran. Batas waktu WIB.
 */
function daftarSemester(jumlahTahun = 3) {
  const kini = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const tahunAjaran =
    kini.getUTCMonth() >= 6 ? kini.getUTCFullYear() : kini.getUTCFullYear() - 1;
  const hasil = [];

  for (let t = tahunAjaran; t > tahunAjaran - jumlahTahun; t -= 1) {
    hasil.push(
      {
        nilai: `${t}-2`,
        label: `Genap ${t}/${t + 1}`,
        dari: `${t + 1}-01-01T00:00:00+07:00`,
        sampai: `${t + 1}-07-01T00:00:00+07:00`,
      },
      {
        nilai: `${t}-1`,
        label: `Ganjil ${t}/${t + 1}`,
        dari: `${t}-07-01T00:00:00+07:00`,
        sampai: `${t + 1}-01-01T00:00:00+07:00`,
      }
    );
  }

  return hasil;
}

/*
 * Tautan unduhan CSV yang bisa dibuka Excel. Pemisahnya titik koma (pengaturan
 * Indonesia) dan diawali BOM agar huruf non-ASCII terbaca. Sel yang diawali
 * = + - @ diberi tanda petik supaya nama ketikan siswa tidak dijalankan
 * Excel sebagai rumus.
 */
function tautanCsv(baris) {
  const sel = (nilai) => {
    let teks = String(nilai ?? "");
    if (/^[=+\-@\t\r]/.test(teks)) teks = `'${teks}`;
    return `"${teks.replace(/"/g, '""')}"`;
  };
  const isi = baris.map((kolom) => kolom.map(sel).join(";")).join("\r\n");
  return `data:text/csv;charset=utf-8,${encodeURIComponent(`\uFEFF${isi}`)}`;
}

function formatPersen(nilai) {
  return `${Math.round(nilai)}%`;
}

function HalamanKonfigurasi() {
  return (
    <main id="main-content" className="page">
      <header className="page-header">
        <div className="container">
          <p className="eyebrow">Rekap nilai</p>
          <h1 className="page-title">Layanan belum dikonfigurasi</h1>
          <p className="page-lead">
            Variabel <code>SUPABASE_URL</code> atau{" "}
            <code>SUPABASE_SERVICE_ROLE_KEY</code> belum diisi. Jalankan{" "}
            <code>supabase/schema.sql</code> lalu isi variabel tersebut di{" "}
            <code>.env.local</code>.
          </p>
        </div>
      </header>
    </main>
  );
}

export default async function RekapNilaiPage(props) {
  const daftarKelas = await daftarRombel();
  const searchParams = await props.searchParams;
  if (!(await punyaAkses())) redirect("/guru/login");

  const supabase = createSupabaseServerClient();
  if (!supabase) return <HalamanKonfigurasi />;

  const kelas = daftarKelas.some((item) => item.slug === searchParams?.kelas)
    ? searchParams.kelas
    : "";

  const pilihanSemester = daftarSemester();
  const semester = pilihanSemester.find(
    (item) => item.nilai === searchParams?.semester
  );

  let kueri = supabase
    .from("kuis_hasil")
    .select("nama, kelas, materi, skor, total")
    .order("dibuat_pada", { ascending: false })
    .limit(BATAS_BARIS);

  if (kelas) kueri = kueri.eq("kelas", kelas);
  if (semester) {
    kueri = kueri
      .gte("dibuat_pada", semester.dari)
      .lt("dibuat_pada", semester.sampai);
  }

  const { data, error } = await kueri;

  const judulMateri = await petaJudulMateri();

  // Agregasi per kelas + materi.
  const peta = new Map();

  for (const baris of data ?? []) {
    if (!Number.isFinite(baris.total) || baris.total <= 0) continue;

    const kunci = `${baris.kelas}|${baris.materi}`;
    const persen = (baris.skor / baris.total) * 100;
    const entri = peta.get(kunci) ?? {
      kelas: baris.kelas,
      materi: baris.materi,
      jumlah: 0,
      jumlahPersen: 0,
      terendah: 100,
      tertinggi: 0,
    };

    entri.jumlah += 1;
    entri.jumlahPersen += persen;
    entri.terendah = Math.min(entri.terendah, persen);
    entri.tertinggi = Math.max(entri.tertinggi, persen);

    peta.set(kunci, entri);
  }

  // Per siswa: nilai terbaik tiap materi dan berapa kali mengerjakan.
  const petaSiswa = new Map();
  for (const baris of data ?? []) {
    if (!baris.nama || !(baris.total > 0)) continue;
    const kunci = `${baris.kelas}|${baris.nama}|${baris.materi}`;
    const entri = petaSiswa.get(kunci) ?? { kunci, kelas: baris.kelas, nama: baris.nama, materi: baris.materi, terbaik: 0, kali: 0 };
    entri.kali += 1;
    entri.terbaik = Math.max(entri.terbaik, (baris.skor / baris.total) * 100);
    petaSiswa.set(kunci, entri);
  }
  const perSiswa = [...petaSiswa.values()].sort(
    (a, b) => a.kelas.localeCompare(b.kelas) || a.nama.localeCompare(b.nama) || a.materi.localeCompare(b.materi)
  );

  // Rata-rata per siswa: dari nilai terbaik tiap materi yang sudah dikerjakan.
  const petaRata = new Map();
  for (const item of perSiswa) {
    const kunci = `${item.kelas}|${item.nama}`;
    const entri = petaRata.get(kunci) ?? { kunci, kelas: item.kelas, nama: item.nama, materi: 0, jumlah: 0 };
    entri.materi += 1;
    entri.jumlah += item.terbaik;
    petaRata.set(kunci, entri);
  }
  const rataSiswa = [...petaRata.values()];

  // Materi dengan rata-rata terendah tampil lebih dulu: guru langsung melihat
  // bagian yang paling perlu diperbaiki.
  const rekap = [...peta.values()]
    .map((entri) => ({
      ...entri,
      rataRata: entri.jumlahPersen / entri.jumlah,
    }))
    .sort((a, b) => a.rataRata - b.rataRata);

  const judul = (item) =>
    judulMateri.get(`${item.kelas.split("-")[0]}|${item.materi}`) ?? item.materi;
  const akhiranBerkas = `${kelas || "semua-kelas"}-${semester?.nilai ?? "semua-waktu"}`;

  const csvRata = tautanCsv([
    ["Nama", "Kelas", "Materi dikerjakan", "Rata-rata"],
    ...rataSiswa.map((item) => [
      item.nama,
      labelKelas(item.kelas),
      item.materi,
      Math.round(item.jumlah / item.materi),
    ]),
  ]);
  const csvRincian = tautanCsv([
    ["Nama", "Kelas", "Materi", "Nilai terbaik", "Dikerjakan"],
    ...perSiswa.map((item) => [
      item.nama,
      labelKelas(item.kelas),
      judul(item),
      Math.round(item.terbaik),
      item.kali,
    ]),
  ]);

  const totalPengerjaan = rekap.reduce((jumlah, item) => jumlah + item.jumlah, 0);
  const rataKeseluruhan =
    totalPengerjaan > 0
      ? rekap.reduce((jumlah, item) => jumlah + item.jumlahPersen, 0) /
        totalPengerjaan
      : 0;

  return (
    <main id="main-content" className="page">
      <header className="page-header">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link href="/guru">Panel guru</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Rekap nilai</span>
          </nav>

          <p className="eyebrow">Rekap nilai</p>
          <h1 className="page-title">Rekap nilai kuis</h1>
          <p className="page-lead">
            Ringkasan hasil kuis per materi, lalu rincian nilai tiap siswa.
          </p>

          <div className="pageMeta">
            <span className="chip chipPrimary">
              <IconClipboard size={15} />
              {totalPengerjaan} pengerjaan
            </span>
            <span className="chip">
              <IconDashboard size={15} />
              {rekap.length} materi
            </span>
            {totalPengerjaan > 0 ? (
              <span className="chip chipInfo">
                <IconTarget size={15} />
                Rata-rata {formatPersen(rataKeseluruhan)}
              </span>
            ) : null}
          </div>
        </div>
      </header>

      <section className="content-section" aria-label="Filter rekap">
        <div className="container">
          <form className="absenToolbar" method="get">
            <div className="authField">
              <label className="authLabel" htmlFor="kelas">
                Kelas
              </label>
              <select
                className="authInput"
                id="kelas"
                name="kelas"
                defaultValue={kelas}
              >
                <option value="">Semua kelas</option>
                {daftarKelas.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.nama}
                  </option>
                ))}
              </select>
            </div>

            <div className="authField">
              <label className="authLabel" htmlFor="semester">
                Semester
              </label>
              <select
                className="authInput"
                id="semester"
                name="semester"
                defaultValue={semester?.nilai ?? ""}
              >
                <option value="">Semua waktu</option>
                {pilihanSemester.map((item) => (
                  <option key={item.nilai} value={item.nilai}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <button className="btn btnSecondary" type="submit">
              Tampilkan
            </button>
          </form>

          {perSiswa.length ? (
            <div className="absenActions">
              <a className="btn btnSecondary" href={csvRata} download={`rata-rata-${akhiranBerkas}.csv`}>
                Unduh rata-rata (Excel)
              </a>
              <a className="btn btnSecondary" href={csvRincian} download={`rincian-nilai-${akhiranBerkas}.csv`}>
                Unduh rincian (Excel)
              </a>
            </div>
          ) : null}
        </div>
      </section>

      <section className="content-section" aria-label="Tabel rekap nilai">
        <div className="container">
          {error ? (
            <p className="emptyState">
              Data belum dapat dimuat. Pastikan tabel <code>kuis_hasil</code>{" "}
              sudah dibuat lewat <code>supabase/schema.sql</code>.
            </p>
          ) : rekap.length === 0 ? (
            <p className="emptyState">
              Belum ada hasil kuis{kelas ? ` di ${labelKelas(kelas)}` : ""}
              {semester ? ` pada semester ${semester.label}` : ""}.
              Rekap akan terisi setelah siswa mengerjakan kuis.
            </p>
          ) : (
            <div className="dashboardTableWrapper">
              <table className="dashboardTable">
                <thead>
                  <tr>
                    <th scope="col">Kelas</th>
                    <th scope="col">Materi</th>
                    <th scope="col">Pengerjaan</th>
                    <th scope="col">Rata-rata</th>
                    <th scope="col">Terendah</th>
                    <th scope="col">Tertinggi</th>
                  </tr>
                </thead>
                <tbody>
                  {rekap.map((item) => (
                    <tr key={`${item.kelas}|${item.materi}`}>
                      <td>{labelKelas(item.kelas)}</td>
                      <th scope="row">
                        {judulMateri.get(`${item.kelas.split("-")[0]}|${item.materi}`) ??
                          item.materi}
                      </th>
                      <td>{item.jumlah}</td>
                      <td>{formatPersen(item.rataRata)}</td>
                      <td>{formatPersen(item.terendah)}</td>
                      <td>{formatPersen(item.tertinggi)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="rekapNote">
            Persentase dihitung dari jumlah jawaban benar dibagi jumlah soal
            materi tersebut. Rincian per siswa ada di bawah.
          </p>

          <div className="absenActions">
            <Link className="btn btnSecondary" href="/guru">
              <IconArrowLeft size={16} />
              Kembali ke panel
            </Link>
          </div>
        </div>
      </section>

      <section className="content-section" aria-label="Rata-rata per siswa">
        <div className="container">
          <h2 className="dashSectionTitle">
            Rata-rata per siswa{semester ? ` (${semester.label})` : ""}
          </h2>
          {!rataSiswa.length ? (
            <p className="emptyState">Belum ada nilai yang tercatat dengan nama siswa.</p>
          ) : (
            <div className="dashboardTableWrapper">
              <table className="dashboardTable">
                <thead>
                  <tr>
                    <th scope="col">Nama</th>
                    <th scope="col">Kelas</th>
                    <th scope="col">Materi dikerjakan</th>
                    <th scope="col">Rata-rata</th>
                  </tr>
                </thead>
                <tbody>
                  {rataSiswa.map((item) => (
                    <tr key={item.kunci}>
                      <td>{item.nama}</td>
                      <td>{labelKelas(item.kelas)}</td>
                      <td>{item.materi}</td>
                      <td>{formatPersen(item.jumlah / item.materi)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <section className="content-section" aria-label="Nilai per siswa">
        <div className="container">
          <h2 className="dashSectionTitle">Nilai per siswa</h2>
          {!perSiswa.length ? (
            <p className="emptyState">Belum ada nilai yang tercatat dengan nama siswa.</p>
          ) : (
            <div className="dashboardTableWrapper">
              <table className="dashboardTable">
                <thead>
                  <tr>
                    <th scope="col">Nama</th>
                    <th scope="col">Kelas</th>
                    <th scope="col">Materi</th>
                    <th scope="col">Nilai terbaik</th>
                    <th scope="col">Dikerjakan</th>
                  </tr>
                </thead>
                <tbody>
                  {perSiswa.map((item) => (
                    <tr key={item.kunci}>
                      <td>{item.nama}</td>
                      <td>{labelKelas(item.kelas)}</td>
                      <td>{judulMateri.get(`${item.kelas.split("-")[0]}|${item.materi}`) ?? item.materi}</td>
                      <td>{formatPersen(item.terbaik)}</td>
                      <td>{item.kali} kali</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
