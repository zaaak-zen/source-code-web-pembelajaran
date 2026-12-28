import Link from "next/link";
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
    <main id="main-content" className="page">
      <section className="content-section">
        <div className="container">
          <p><Link href="/guru">← Panel guru</Link></p>
          <h1 className="page-title">Daftar murid</h1>
          <p>
            {kelas.map((k) => (
              <Link key={k.slug} href={`?kelas=${k.slug}`} className={`btn btnSm ${k.slug === pilih?.slug ? "btnPrimary" : "btnSecondary"}`} style={{ margin: 4 }}>
                {k.nama}
              </Link>
            ))}
          </p>
          {error && <p role="alert">Daftar murid belum bisa dibaca.</p>}
          {!error && <p>{data.length} murid di {pilih?.nama}</p>}
          <ol style={{ paddingLeft: "1.5rem", lineHeight: 2.2 }}>
            {(data ?? []).map((m) => <li key={m.id}>{m.nama}</li>)}
          </ol>
        </div>
      </section>
    </main>
  );
}
