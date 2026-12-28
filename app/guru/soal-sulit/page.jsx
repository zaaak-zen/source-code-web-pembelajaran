import PilihKelas from "@/components/Guru/PilihKelas";
import KerangkaGuru from "@/components/Guru/KerangkaGuru";
import { redirect } from "next/navigation";
import { punyaAkses } from "@/lib/guru/akses";
import { daftarRombel } from "@/lib/kelas/daftar";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Soal sering salah" };

export default async function Halaman(props) {
  if (!(await punyaAkses())) redirect("/guru/login");
  const q = await props.searchParams;
  const kelas = await daftarRombel();
  const pilih = kelas.find((k) => k.slug === q?.kelas) ?? kelas[0];
  const { data, error } = await createSupabaseServerClient()
    .from("jawaban_soal").select("materi,pertanyaan,benar")
    .eq("kelas", pilih?.slug ?? "").order("dibuat_pada", { ascending: false }).limit(1000);

  const peta = new Map();
  for (const j of data ?? []) {
    const kunci = `${j.materi}|${j.pertanyaan}`;
    const s = peta.get(kunci) ?? { kunci, materi: j.materi, pertanyaan: j.pertanyaan, salah: 0, total: 0 };
    s.total += 1;
    if (!j.benar) s.salah += 1;
    peta.set(kunci, s);
  }
  const daftar = [...peta.values()].filter((s) => s.salah)
    .sort((a, b) => b.salah / b.total - a.salah / a.total || b.salah - a.salah).slice(0, 10);

  return (
    <KerangkaGuru label="Soal sering salah" judul="Soal sering salah" keterangan="Sepuluh soal kuis yang paling sering dijawab salah, supaya bisa dibahas ulang.">
      <PilihKelas key={pilih?.slug} kelas={kelas} pilih={pilih?.slug} />
      {error ? (
        <p className="emptyState">Data belum bisa dibaca. Jalankan sql/kelas-rombel.sql di Supabase.</p>
      ) : !daftar.length ? (
        <p className="emptyState">Belum ada jawaban salah di kelas ini.</p>
      ) : (
        <div className="dashboardTableWrapper">
          <table className="dashboardTable">
            <thead><tr><th scope="col">Pertanyaan</th><th scope="col">Salah</th></tr></thead>
            <tbody>
              {daftar.map((s) => <tr key={s.kunci}><td>{s.pertanyaan}</td><td>{s.salah} dari {s.total}</td></tr>)}
            </tbody>
          </table>
        </div>
      )}
    </KerangkaGuru>
  );
}
