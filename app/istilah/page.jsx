import daftarIstilah from "@/config/istilah";

export const metadata = {
  title: "Daftar istilah",
};

export default function IstilahPage() {
  const urut = [...daftarIstilah].sort((a, b) => a.istilah.localeCompare(b.istilah, "id"));

  return (
    <main id="main-content" className="page">
      <header className="page-header">
        <div className="container">
          <p className="eyebrow">Kamus kecil</p>
          <h1 className="page-title">Daftar istilah</h1>
          <p className="page-lead">
            Kata-kata Informatika dijelaskan dengan bahasa sehari-hari.
          </p>
        </div>
      </header>

      <section className="content-section" aria-label="Daftar istilah">
        <div className="container">
          <ul className="featureGrid">
            {urut.map((item) => (
              <li key={item.istilah} className="featureCard">
                <h2 className="featureTitle">{item.istilah}</h2>
                <p className="featureText">{item.arti}</p>
                <p className="featureText">
                  <em>{item.contoh}</em>
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
