import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import educationConfig from "@/config/education";
import { punyaAkses } from "@/lib/guru/akses";
import { kodeQr } from "@/lib/kelas/qr";
import SegarkanQr from "@/components/Guru/SegarkanQr";

export const dynamic = "force-dynamic";
export const metadata = { title: "QR absensi", robots: { index: false } };

export default async function QrAbsenPage(props) {
  const searchParams = await props.searchParams;
  if (!(await punyaAkses())) redirect("/guru/login");

  const daftarKelas = educationConfig.jenjang[0]?.kelas ?? [];
  const kelas =
    daftarKelas.find((item) => item.slug === searchParams?.kelas) ?? daftarKelas[0];

  const kode = kelas ? kodeQr(kelas.slug) : null;
  let gambar = "";

  if (kode) {
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    const protokol = h.get("x-forwarded-proto") ?? "http";
    gambar = await QRCode.toDataURL(
      `${protokol}://${host}/api/absen-qr?kelas=${kelas.slug}&kode=${kode}`,
      { width: 480, margin: 2 }
    );
  }

  return (
    <main id="main-content" className="page">
      <div className="container" style={{ textAlign: "center", padding: "2rem 1rem" }}>
        <h1 className="page-title">Absen {kelas?.nama}</h1>
        <p>Pindai dengan kamera HP. QR berganti tiap 5 menit.</p>

        <p className="absenActions" style={{ justifyContent: "center" }}>
          {daftarKelas.map((item) => (
            <Link
              key={item.slug}
              className={item.slug === kelas?.slug ? "btn btnPrimary" : "btn btnSecondary"}
              href={`/guru/absen/qr?kelas=${item.slug}`}
            >
              {item.nama}
            </Link>
          ))}
        </p>

        {gambar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
  src={gambar}
  alt="QR absensi"
  style={{ display: "block", width: "min(480px, 100%)", margin: "0 auto" }} />
        ) : (
          <p role="alert">QR belum bisa dibuat. Isi KUIS_SECRET di server.</p>
        )}

        <p>
          <Link className="btn btnGhost" href="/guru/absen">Kembali ke absensi</Link>
        </p>
        <SegarkanQr />
      </div>
    </main>
  );
}
