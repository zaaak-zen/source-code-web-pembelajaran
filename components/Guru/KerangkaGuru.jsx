import Link from "next/link";
import { IconArrowLeft } from "@/components/Icons/Icons";

/* Kepala halaman dan tombol kembali, sama dengan halaman guru lainnya. */
export default function KerangkaGuru({ label, judul, keterangan, children }) {
  return (
    <main id="main-content" className="page">
      <header className="page-header">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Beranda</Link>
            <span aria-hidden="true">/</span>
            <Link href="/guru">Dashboard Guru</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{label}</span>
          </nav>
          <p className="eyebrow">{label}</p>
          <h1 className="page-title">{judul}</h1>
          <p className="page-lead">{keterangan}</p>
        </div>
      </header>
      <section className="content-section" aria-label={judul}>
        <div className="container">
          {children}
          <div className="absenActions">
            <Link className="btn btnSecondary" href="/guru">
              <IconArrowLeft size={16} />
              Kembali ke dashboard
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
