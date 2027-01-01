import Link from "next/link";
import educationConfig from "@/config/education";
import {
  IconArrowRight,
  IconBook,
  IconCalendar,
  IconCompass,
} from "@/components/Icons/Icons";

/*
 * Tentang sekolah (/tentang)
 *
 * Profil dan sejarah sekolah, dipindahkan dari beranda.
 */

export const metadata = {
  title: "Tentang",
};

function SectionHeading({ eyebrow, id, title }) {
  return (
    <header className="sectionHead">
      <p className="eyebrow">{eyebrow}</p>
      <h2 id={id} className="sectionTitle">
        {title}
      </h2>
    </header>
  );
}

export default function TentangPage() {
  const { school, sejarah, tahunBerdiri } = educationConfig;
  const jenjang = educationConfig.jenjang[0] ?? null;

  return (
    <div className="page">
      <main id="main-content">
        <header className="page-header">
          <div className="container">
            <p className="eyebrow">Tentang</p>
            <h1 className="page-title">{school.name}</h1>
          </div>
        </header>

        {/* ---------- Profil sekolah ---------- */}
        <section className="section" aria-labelledby="profil-sekolah">
          <div className="container">
            <SectionHeading
              eyebrow="Profil Sekolah"
              id="profil-sekolah"
              title="Tentang sekolah kami"
            />

            <div className="profileGrid">
              <article className="profileCard">
                <h3 className="profileName">{school.name}</h3>
                <p className="profileDescription">{school.description}</p>
              </article>

              <ul className="profileList" aria-label="Informasi sekolah">
                <li className="profileItem">
                  <span className="profileItemIcon" aria-hidden="true">
                    <IconCompass size={17} />
                  </span>
                  <span>
                    <span className="profileLabel">Alamat</span>
                    <span className="profileValue">{school.address}</span>
                  </span>
                </li>
                <li className="profileItem">
                  <span className="profileItemIcon" aria-hidden="true">
                    <IconCalendar size={17} />
                  </span>
                  <span>
                    <span className="profileLabel">Berdiri sejak</span>
                    <span className="profileValue">{tahunBerdiri}</span>
                  </span>
                </li>
                <li className="profileItem">
                  <span className="profileItemIcon" aria-hidden="true">
                    <IconBook size={17} />
                  </span>
                  <span>
                    <span className="profileLabel">Jenjang</span>
                    <span className="profileValue">
                      {jenjang ? jenjang.nama : "Sekolah Menengah Kejuruan"}
                    </span>
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* ---------- Sejarah ---------- */}
        <section className="section" aria-labelledby="sejarah">
          <div className="container">
            <SectionHeading
              eyebrow="Sejarah Sekolah"
              id="sejarah"
              title="Perjalanan sekolah kami"
            />

            <div className="visionBox">
              <p className="vision-label">Berdiri sejak {tahunBerdiri}</p>
              <p className="vision-text">{sejarah}</p>
            </div>
          </div>
        </section>

        <section className="content-section">
          <div className="container">
            <Link className="btn btnPrimary" href="/smk">
              Mulai belajar
              <IconArrowRight size={18} />
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
