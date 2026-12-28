import KerangkaGuru from "@/components/Guru/KerangkaGuru";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { punyaAkses } from "@/lib/guru/akses";
import { daftarRombel } from "@/lib/kelas/daftar";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pengumuman kelas" };

async function kirim(formData) {
  "use server";
  if (!(await punyaAkses())) redirect("/guru/login");
  const kelas = String(formData.get("kelas") ?? "");
  const isi = String(formData.get("isi") ?? "").trim().slice(0, 500);
  const { error } = isi ? await createSupabaseServerClient().from("pengumuman").insert({ kelas, isi }) : {};
  revalidatePath("/guru/pengumuman");
  redirect(`/guru/pengumuman${error ? "?galat=1" : ""}`);
}

async function hapus(formData) {
  "use server";
  if (!(await punyaAkses())) redirect("/guru/login");
  await createSupabaseServerClient().from("pengumuman").delete().eq("id", Number(formData.get("id")));
  revalidatePath("/guru/pengumuman");
}

export default async function Halaman(props) {
  if (!(await punyaAkses())) redirect("/guru/login");
  const q = await props.searchParams;
  const kelas = await daftarRombel();
  const { data, error } = await createSupabaseServerClient()
    .from("pengumuman").select("id,kelas,isi").order("dibuat_pada", { ascending: false }).limit(20);
  const nama = (slug) => kelas.find((k) => k.slug === slug)?.nama ?? slug;

  return (
    <KerangkaGuru label="Pengumuman" judul="Pengumuman kelas" keterangan="Tiga pengumuman terbaru tampil di halaman kelas yang dipilih.">
      {(error || q?.galat) && <p className="authMessage authMessageError" role="alert">Belum bisa disimpan. Jalankan sql/pengumuman.sql di Supabase.</p>}
      <form action={kirim} style={{ display: "grid", gap: 16, maxWidth: 560, marginBottom: 32 }}>
        <div className="authField">
          <label className="authLabel" htmlFor="kelas">Kelas</label>
          <select id="kelas" name="kelas" className="authInput">
            {kelas.map((k) => <option key={k.slug} value={k.slug}>{k.nama}</option>)}
          </select>
        </div>
        <div className="authField">
          <label className="authLabel" htmlFor="isi">Isi pengumuman</label>
          <textarea id="isi" name="isi" className="authInput" rows={4} maxLength={500} required placeholder="Contoh: Besok ada kuis Bab 2." />
        </div>
        <button type="submit" className="btn btnPrimary">Kirim pengumuman</button>
      </form>
      {!data?.length ? (
        <p className="emptyState">Belum ada pengumuman.</p>
      ) : (
        <div className="dashboardTableWrapper">
          <table className="dashboardTable">
            <thead><tr><th scope="col">Kelas</th><th scope="col">Pengumuman</th><th scope="col">Aksi</th></tr></thead>
            <tbody>
              {data.map((p) => (
                <tr key={p.id}>
                  <td>{nama(p.kelas)}</td>
                  <td style={{ whiteSpace: "pre-wrap" }}>{p.isi}</td>
                  <td>
                    <form action={hapus}>
                      <input type="hidden" name="id" value={p.id} />
                      <button type="submit" className="btn btnSecondary btnSm">Hapus</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </KerangkaGuru>
  );
}
