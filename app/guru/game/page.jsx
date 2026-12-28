import { daftarRombel } from "@/lib/kelas/daftar";
import { redirect } from "next/navigation";
import { punyaAkses } from "@/lib/guru/akses";
import { ambilMateri } from "@/lib/materi/kelas";
import { ambilPetaBank } from "@/lib/kuis/bank";
import Arena from "@/components/Game/Arena";

export const dynamic = "force-dynamic";
export const metadata = { title: "Arena Game" };

export default async function Halaman() {
  const daftarKelas = await daftarRombel();
  if (!(await punyaAkses())) redirect("/guru/login");
  const peta = (await ambilPetaBank()) ?? new Map();
  const daftar = [];
  for (const kunci of peta.keys()) {
    const [kelas, slug] = kunci.split("|");
    const materi = await ambilMateri(kelas, slug);
    if (materi) daftar.push({ kelas, slug, judul: materi.judul });
  }
  return (
    <main id="main-content" className="page">
      <section className="content-section">
        <div className="container">
          <h1 className="page-title">Arena Game</h1>
          {daftarKelas.map((k) => {
            const materi = daftar.filter((m) => m.kelas === k.slug.split("-")[0]);
            return (
              <div key={k.slug}>
                <h2>{k.nama}</h2>
                {materi.length ? <Arena kelas={k.slug} guru materi={materi} /> : <p>Belum ada soal kuis.</p>}
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
