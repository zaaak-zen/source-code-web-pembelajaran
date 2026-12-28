import { redirect } from "next/navigation";
import { punyaAksesKelas } from "@/lib/kelas/akses";
import { sudahAbsenHariIni } from "@/lib/kelas/absensi";
import Arena from "@/components/Game/Arena";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mode Game" };

export default async function Halaman(props) {
  const params = await props.params;
  if (!(await punyaAksesKelas(params.kelas))) redirect("/smk?galat=akses");
  if (!(await sudahAbsenHariIni(params.kelas))) {
    redirect(`/smk/${params.kelas}/absen?lanjut=${encodeURIComponent(`/smk/${params.kelas}/game`)}`);
  }
  return (
    <main id="main-content" className="page">
      <section className="content-section">
        <div className="container"><Arena kelas={params.kelas} /></div>
      </section>
    </main>
  );
}
