import Link from "next/link";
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
    <main id="main-content" className="page">
      <section className="content-section">
        <div className="container">
          <p><Link href="/guru/kuis">← Soal kuis</Link></p>
          <h1 className="page-title">Soal sering salah</h1>
          <p>
            {kelas.map((k) => (
              <Link key={k.slug} href={`?kelas=${k.slug}`} className={`btn btnSm ${k.slug === pilih?.slug ? "btnPrimary" : "btnSecondary"}`} style={{ margin: 4 }}>
                {k.nama}
              </Link>
            ))}
          </p>
          {error && <p role="alert">Data belum bisa dibaca. Jalankan sql/kelas-rombel.sql di Supabase.</p>}
          {!error && !daftar.length && <p>Belum ada jawaban salah di kelas ini.</p>}
          <ol>
            {daftar.map((s) => (
              <li key={s.kunci} style={{ marginBottom: 16 }}>
                <strong>{s.pertanyaan}</strong>
                <br />
                Salah {s.salah} dari {s.total} jawaban
              </li>
            ))}
          </ol>
        </div>
      </section>
    </main>
  );
}
