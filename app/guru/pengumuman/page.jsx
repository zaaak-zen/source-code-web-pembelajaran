import Link from "next/link";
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
    <main id="main-content" className="page">
      <section className="content-section">
        <div className="container">
          <p><Link href="/guru">← Panel guru</Link></p>
          <h1 className="page-title">Pengumuman kelas</h1>
          {(error || q?.galat) && <p role="alert">Belum bisa disimpan. Jalankan sql/pengumuman.sql di Supabase.</p>}
          <form action={kirim} style={{ display: "grid", gap: 8, maxWidth: 520, margin: "1.5rem 0" }}>
            <select name="kelas" className="authInput" aria-label="Kelas">
              {kelas.map((k) => <option key={k.slug} value={k.slug}>{k.nama}</option>)}
            </select>
            <textarea name="isi" className="authInput" aria-label="Isi pengumuman" rows={4} maxLength={500} required placeholder="Contoh: Besok ada kuis Bab 2." />
            <button type="submit" className="btn btnPrimary">Kirim pengumuman</button>
          </form>
          {(data ?? []).map((p) => (
            <form key={p.id} action={hapus} className="card" style={{ marginBottom: 12 }}>
              <strong>{nama(p.kelas)}</strong>
              <p style={{ whiteSpace: "pre-wrap" }}>{p.isi}</p>
              <input type="hidden" name="id" value={p.id} />
              <button type="submit" className="btn btnSecondary btnSm">Hapus</button>
            </form>
          ))}
        </div>
      </section>
    </main>
  );
}
