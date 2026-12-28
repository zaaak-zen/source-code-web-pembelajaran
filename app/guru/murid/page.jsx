import PilihKelas from "@/components/Guru/PilihKelas";
import KerangkaGuru from "@/components/Guru/KerangkaGuru";
import { redirect } from "next/navigation";
import { punyaAkses } from "@/lib/guru/akses";
import { daftarRombel } from "@/lib/kelas/daftar";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Daftar murid" };

export default async function Halaman(props) {
  if (!(await punyaAkses())) redirect("/guru/login");
  const q = await props.searchParams;
  const kelas = await daftarRombel();
  const pilih = kelas.find((k) => k.slug === q?.kelas) ?? kelas[0];
  const { data, error } = await createSupabaseServerClient()
    .from("siswa").select("id,nama").eq("kelas", pilih?.slug ?? "").order("nama");

  return (
    <KerangkaGuru label="Daftar murid" judul="Daftar murid" keterangan="Nama murid yang tercatat di tiap kelas.">
      <PilihKelas key={pilih?.slug} kelas={kelas} pilih={pilih?.slug} />
      {error ? (
        <p className="emptyState">Daftar murid belum bisa dibaca.</p>
      ) : !data.length ? (
        <p className="emptyState">Belum ada murid di {pilih?.nama}.</p>
      ) : (
        <div className="dashboardTableWrapper">
          <table className="dashboardTable">
            <thead><tr><th scope="col">No</th><th scope="col">Nama</th></tr></thead>
            <tbody>
              {data.map((m, i) => <tr key={m.id}><td>{i + 1}</td><td>{m.nama}</td></tr>)}
            </tbody>
          </table>
        </div>
      )}
    </KerangkaGuru>
  );
}
