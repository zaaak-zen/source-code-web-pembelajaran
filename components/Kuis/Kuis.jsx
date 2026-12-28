"use client";

/*
 * Komponen kuis (Client Component)
 *
 * Tanggung jawab: meminta soal ke /api/kuis, menampilkan pilihan ganda, lalu
 * meminta penilaian ke /api/kuis/nilai.
 *
 * Catatan:
 * - Soal berasal dari bank soal yang dibuat guru, bukan dibuat saat siswa
 *   mengerjakan. Setiap permintaan mengembalikan urutan acak dari bank yang sama.
 * - Kunci jawaban tidak ada di browser; penilaian dilakukan server.
 * - Jumlah soal tidak dikirim dari sini; server membacanya dari bank soal.
 * - Tidak ada akun: siswa memilih namanya dari daftar kelas sebelum mulai.
 *   Bila namanya belum terdaftar, ia boleh mengetiknya (dan nama itu ikut
 *   ditambahkan ke daftar agar konsisten). Nama divalidasi ulang di server
 *   dan dipakai untuk papan skor serta riwayat nilai, bukan untuk login.
 * - Setelah dinilai, server mengembalikan skor, pembahasan, dan papan skor
 *   (satu baris per nama berisi skor terbaik).
 */

import { useEffect, useRef, useState } from "react";
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconCheckCircle,
  IconTarget,
  IconTrophy,
  IconX,
  IconXCircle,
} from "@/components/Icons/Icons";
import styles from "./Kuis.module.css";
import Selesai from "./Selesai";
import TombolSuara from "@/components/Game/TombolSuara";
import Peringkat from "@/components/Peringkat/Peringkat";
import MemeLayar, { memeAcak, memeAkhir } from "./Meme";
import { DETIK_PER_SOAL, hitungPoin } from "@/lib/kuis/poin";
import { bukaSuara, putarSuara } from "@/lib/kuis/suara";

export default function Kuis({ kelas, materi, judul, jumlahSoal, namaSiswa }) {
  const nama = namaSiswa; // dari absen
  const [token, setToken] = useState(null);
  const [soal, setSoal] = useState(null);
  const [jawaban, setJawaban] = useState({});
  const [hasil, setHasil] = useState(null);
  const [skor, setSkor] = useState(null);
  const [tersimpan, setTersimpan] = useState(false);
  const [papanSkor, setPapanSkor] = useState(null);
  const [peringkatKelas, setPeringkatKelas] = useState(null);
  const [status, setStatus] = useState("idle");
  const [pesan, setPesan] = useState("");
  const [dinilai, setDinilai] = useState(false);
  // Soal yang sedang tampil dalam mode satu-soal-per-layar.
  const [nomor, setNomor] = useState(0);
  // Hasil periksa per soal, dan meme yang sedang tampil.
  const [cek, setCek] = useState({});
  const [memeAktif, setMemeAktif] = useState(null);
  // Tiap meme baru: putar suaranya, lalu hilangkan setelah 1,8 detik.
  useEffect(() => {
    if (!memeAktif) return;
    putarSuara(memeAktif.suara);
    const hilang = setTimeout(() => setMemeAktif(null), 1800);
    return () => clearTimeout(hilang);
  }, [memeAktif]);

  // Selama mengerjakan, meme acak muncul tiap 10-20 detik.
  useEffect(() => {
    if (!soal || dinilai) return;
    let jeda;
    const jadwalkan = () => {
      jeda = setTimeout(() => {
        setMemeAktif((ada) => ada ?? memeAcak("pilih"));
        jadwalkan();
      }, 10000 + Math.random() * 10000);
    };
    jadwalkan();
    return () => clearTimeout(jeda);
  }, [soal, dinilai]);

  // Sisa detik tiap soal, dan sisa detik saat soal itu dijawab.
  const [sisa, setSisa] = useState({});
  const [sisaSaatJawab, setSisaSaatJawab] = useState({});
  const sisaSekarang = sisa[nomor] ?? DETIK_PER_SOAL;
  // True selama jawaban dikirim ke server untuk diperiksa.
  const [memeriksa, setMemeriksa] = useState(false);
  // Soal yang sudah dicoba diperiksa otomatis saat waktunya habis.
  const otomatis = useRef(new Set());

  // Satpam: selama soal dikerjakan, jalan keluar disembunyikan.
  const mengerjakan = Boolean(soal) && !dinilai && (status === "ready" || status === "menilai");
  useEffect(() => {
    if (!mengerjakan) return;
    const akar = document.documentElement;
    akar.dataset.kuis = "jalan";
    // Muat ulang atau tutup tab: browser bertanya dulu.
    const tahan = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    // Tombol kembali: tetap di halaman kuis.
    const balik = () => history.pushState(null, "", location.href);
    balik();
    window.addEventListener("beforeunload", tahan);
    window.addEventListener("popstate", balik);
    return () => {
      delete akar.dataset.kuis;
      window.removeEventListener("beforeunload", tahan);
      window.removeEventListener("popstate", balik);
    };
  }, [mengerjakan]);

  useEffect(() => {
    if (!soal || dinilai || status !== "ready") return;
    // Sudah diperiksa: waktu berhenti.
    if (cek[nomor] || memeriksa) return;

    // Waktu habis: pindah sendiri ke soal berikutnya.
    if (sisaSekarang <= 0) {
      // Sudah memilih tapi belum menekan Lanjut: periksa pilihannya.
      if (jawaban[nomor] !== undefined) {
        if (!otomatis.current.has(nomor)) {
          otomatis.current.add(nomor);
          kunciJawaban(nomor);
        }
        return;
      }
      setMemeAktif((ada) => ada ?? memeAcak("habis"));
      if (nomor >= soal.length - 1) return;
      const pindah = setTimeout(() => setNomor(nomor + 1), 1500);
      return () => clearTimeout(pindah);
    }

    const detak = setTimeout(
      () => setSisa((lama) => ({ ...lama, [nomor]: sisaSekarang - 1 })),
      1000
    );
    return () => clearTimeout(detak);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [soal, dinilai, status, nomor, sisaSekarang, jawaban, cek, memeriksa]);

  function aturUlang() {
    setJawaban({});
    setHasil(null);
    setSkor(null);
    setTersimpan(false);
    setPapanSkor(null);
    setPeringkatKelas(null);
    setDinilai(false);
    setPesan("");
    setNomor(0);
    setSisa({});
    setSisaSaatJawab({});
    setCek({});
    setMemeriksa(false);
    otomatis.current.clear();
    setMemeAktif(null);
  }

  async function muatSoal() {
    if (!nama.trim()) return;
    bukaSuara(); // dibuka saat tombol mulai ditekan

    setStatus("loading");
    setPesan("");
    setToken(null);
    setSoal(null);
    aturUlang();

    try {
      const respons = await fetch("/api/kuis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kelas, materi }),
      });

      const data = await respons.json().catch(() => ({}));

      if (
        !respons.ok ||
        typeof data.token !== "string" ||
        !Array.isArray(data.soal) ||
        data.soal.length === 0
      ) {
        throw new Error(data.error || "Gagal menyusun soal.");
      }

      setToken(data.token);
      setSoal(data.soal);
      setStatus("ready");
    } catch (error) {
      setStatus("error");
      setPesan(error.message || "Gagal menyusun soal.");
    }
  }

  /* Memilih saja; masih bisa diganti sampai tombol Lanjut ditekan. */
  function pilih(indexSoal, indexPilihan) {
    const waktu = sisa[indexSoal] ?? DETIK_PER_SOAL;
    if (dinilai || waktu <= 0 || cek[indexSoal] || memeriksa) return;

    bukaSuara();
    setPesan("");
    setJawaban((lama) => ({ ...lama, [indexSoal]: indexPilihan }));
  }

  /* Periksa dan kunci jawaban, tampilkan hasilnya, lalu pindah soal. */
  async function kunciJawaban(indexSoal) {
    bukaSuara();
    setMemeriksa(true);
    setPesan("");

    try {
      const respons = await fetch("/api/kuis/cek", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          nomor: indexSoal,
          pilihan: jawaban[indexSoal],
        }),
      });
      const data = await respons.json().catch(() => ({}));
      if (!respons.ok) throw new Error(data.error);

      setSisaSaatJawab((lama) => ({
        ...lama,
        [indexSoal]: sisa[indexSoal] ?? DETIK_PER_SOAL,
      }));
      setJawaban((lama) => ({ ...lama, [indexSoal]: data.pilihan }));
      setCek((lama) => ({ ...lama, [indexSoal]: data }));
      setMemeAktif(memeAcak(data.benar ? "benar" : "salah"));

      // Beri waktu melihat hasilnya sebelum pindah.
      if (indexSoal < soal.length - 1) {
        setTimeout(
          () => setNomor((n) => (n === indexSoal ? indexSoal + 1 : n)),
          1800
        );
      }
    } catch (error) {
      setPesan(error.message || "Jawaban gagal diperiksa. Tekan Lanjut lagi.");
    } finally {
      setMemeriksa(false);
    }
  }

  async function periksa(event) {
    event.preventDefault();
    if (!soal || !token) return;

    setStatus("menilai");
    setPesan("");

    try {
      const respons = await fetch("/api/kuis/nilai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          nama: nama.trim(),
          jawaban: soal.map((_, index) => jawaban[index]),
        }),
      });

      const data = await respons.json().catch(() => ({}));

      if (!respons.ok || !Array.isArray(data.hasil)) {
        throw new Error(data.error || "Gagal menilai jawaban.");
      }

      setHasil(data.hasil);
      setSkor({ benar: data.skor, total: data.total });
      setTersimpan(Boolean(data.tersimpan));
      setPapanSkor(data.papanSkor ?? null);
      setPeringkatKelas(data.peringkatKelas ?? null);
      setDinilai(true);
      setMemeAktif(null);
      putarSuara(memeAkhir(data.skor)?.suara);
      setStatus("ready");
    } catch (error) {
      setStatus("ready");
      setPesan(error.message || "Gagal menilai jawaban. Coba lagi.");
    }
  }

  const semuaDijawab = soal
    ? soal.every(
        (_, index) => jawaban[index] !== undefined || sisa[index] === 0
      )
    : false;

  const jumlahDijawab = soal
    ? soal.filter((_, index) => jawaban[index] !== undefined).length
    : 0;

  const persenDijawab = soal?.length
    ? Math.round((jumlahDijawab / soal.length) * 100)
    : 0;

  const persenSkor =
    skor && skor.total > 0 ? Math.round((skor.benar / skor.total) * 100) : 0;

  return (
    <section className={styles.kuis} aria-labelledby="kuis-title">
      <header className={styles.header}>
        <TombolSuara />
        <div className={styles.eyebrowRow}>
          <span className={styles.eyebrow}>
            <IconTarget size={14} />
            Kuis
          </span>
          {soal ? (
            <span className={styles.counter}>
              {jumlahDijawab} / {soal.length} dijawab
            </span>
          ) : (
            <span className={styles.counter}>{jumlahSoal} soal</span>
          )}
        </div>

        <h2 id="kuis-title" className={styles.title}>
          Uji pemahaman: {judul}
        </h2>
        <p className={styles.meta}>
          Soal pilihan ganda disiapkan guru dari materi ini. Urutan soal dan
          pilihan diacak untuk setiap pengerjaan, jadi nomor soalnya bisa
          berbeda dengan teman.
        </p>
      </header>

      {status === "idle" ? (
        <div className={styles.start}>
          <span className={styles.startIcon} aria-hidden="true">
            <IconTarget size={26} />
          </span>
          <div className={styles.startTextWrap}>
            <p className={styles.startTitle}>{jumlahSoal} soal pilihan ganda</p>
            <p className={styles.startText}>
              Jawab semua soal, lalu lihat skor, pembahasan, dan
              papan skor materi ini. Tidak perlu akun.
            </p>
          </div>

          <div className={styles.startForm}>
            <p className={styles.namaLabel}>
              Mengerjakan sebagai <strong>{nama}</strong>
            </p>

            <button type="button" className="btn btnPrimary" onClick={muatSoal}>
              Mulai kuis
              <IconArrowRight size={17} />
            </button>

            <p className={styles.namaHint}>
              Bukan kamu? Buka halaman absen, lalu tekan &ldquo;Bukan saya&rdquo;.
            </p>
          </div>
        </div>
      ) : null}

      {status === "loading" ? (
        <div className={styles.loading} role="status">
          <span className={styles.spinner} aria-hidden="true" />
          <p>Menyiapkan soal...</p>
        </div>
      ) : null}

      {status === "error" ? (
        <div className={styles.error} role="alert">
          <p>{pesan}</p>
          <button
            type="button"
            className="btn btnSecondary btnSm"
            onClick={muatSoal}
          >
            Coba lagi
          </button>
        </div>
      ) : null}

      {(status === "ready" || status === "menilai") && soal ? (
        <form onSubmit={periksa}>
          <MemeLayar isi={memeAktif} />
          {dinilai ? <Selesai /> : null}
          {/*
           * Satu soal per layar, seperti kuis game. Saat sudah dinilai, semua
           * soal bisa ditelusuri kembali dengan tombol Sebelumnya/Lanjut untuk
           * membaca pembahasan.
           */}
          <div className={styles.soalNav} aria-hidden="true">
            {soal.map((_, index) => {
              const terjawab = jawaban[index] !== undefined;
              const kunciNav = hasil ? hasil[index] : null;

              return (
                <span
                  key={index}
                  className={[
                    styles.dot,
                    index === nomor ? styles.dotAktif : "",
                    terjawab && !dinilai ? styles.dotTerjawab : "",
                    dinilai && kunciNav?.benar ? styles.dotBenar : "",
                    dinilai && kunciNav && !kunciNav.benar
                      ? styles.dotSalah
                      : "",
                  ]
                    .join(" ")
                    .trim()}
                />
              );
            })}
          </div>

          {!dinilai ? (
            <div className={styles.progressRow}>
              <div
                className={styles.progress}
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={persenDijawab}
                aria-label="Kemajuan menjawab soal"
              >
                <span
                  className={styles.progressFill}
                  style={{ width: `${persenDijawab}%` }}
                />
              </div>
              <span className={styles.progressText}>
                Soal {nomor + 1} dari {soal.length}
              </span>
            </div>
          ) : null}

          {soal.map((item, indexSoal) => {
            if (indexSoal !== nomor) return null;

            const jawabanDipilih = jawaban[indexSoal];
            const kunci = hasil ? hasil[indexSoal] : (cek[indexSoal] ?? null);
            const benar = kunci?.benar;
            const salah = kunci && !kunci.benar;

            return (
              <div
                key={indexSoal}
                className={[
                  styles.soalKartu,
                  benar ? styles.soalBenar : "",
                  salah ? styles.soalSalah : "",
                ]
                  .join(" ")
                  .trim()}
              >
                <div className={styles.soalBadge}>
                  <span className={styles.soalBadgeNomor}>
                    {indexSoal + 1}
                  </span>
                  <span className={styles.soalBadgeLabel}>
                    dari {soal.length}
                  </span>
                </div>

                {!dinilai ? (
                  <div style={{ marginBottom: "0.75rem" }}>
                    <progress
                      value={sisaSekarang}
                      max={DETIK_PER_SOAL}
                      aria-label="Sisa waktu"
                      style={{ width: "100%" }}
                    />
                    <p>⏱️ {sisaSekarang} detik</p>
                  </div>
                ) : null}

                <fieldset
                  className={styles.fieldset}
                  disabled={
                    dinilai || sisaSekarang <= 0 || Boolean(kunci) || memeriksa
                  }
                >
                  <legend className={styles.legend}>
                    <span>{item.pertanyaan}</span>
                  </legend>

                  <div className={styles.pilihan}>
                    {item.pilihan.map((pilihan, indexPilihan) => {
                      const dipilih = jawabanDipilih === indexPilihan;
                      const kunciTampil =
                        kunci?.jawaban === indexPilihan;
                      const salahPilih =
                        Boolean(kunci) &&
                        dipilih &&
                        kunci?.jawaban !== indexPilihan;

                      return (
                        <label
                          key={indexPilihan}
                          className={[
                            styles.opsi,
                            kunciTampil ? styles.opsiBenar : "",
                            salahPilih ? styles.opsiSalah : "",
                            dipilih && !kunci ? styles.opsiDipilih : "",
                          ]
                            .join(" ")
                            .trim()}
                        >
                          <input
                            type="radio"
                            name={`soal-${indexSoal}`}
                            value={indexPilihan}
                            checked={dipilih}
                            onChange={() => pilih(indexSoal, indexPilihan)}
                          />
                          <span className={styles.opsiLetter}>
                            {String.fromCharCode(65 + indexPilihan)}
                          </span>
                          <span className={styles.opsiText}>{pilihan}</span>
                          {kunciTampil ? (
                            <span className={styles.opsiMark} aria-hidden="true">
                              <IconCheck size={16} />
                            </span>
                          ) : null}
                          {salahPilih ? (
                            <span className={styles.opsiMark} aria-hidden="true">
                              <IconX size={16} />
                            </span>
                          ) : null}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                {!dinilai && sisaSekarang <= 0 ? <p>⌛ Waktu habis.</p> : null}

                {kunci ? (
                  <div
                    className={[
                      styles.feedback,
                      kunci.benar ? styles.feedbackBenar : styles.feedbackSalah,
                    ]
                      .join(" ")
                      .trim()}
                    role="status"
                  >
                    <span className={styles.feedbackIkon} aria-hidden="true">
                      {kunci.benar ? (
                        <IconCheckCircle size={26} />
                      ) : (
                        <IconXCircle size={26} />
                      )}
                    </span>
                    <div className={styles.feedbackIsi}>
                      <p className={styles.feedbackJudul}>
                        {kunci.benar
                          ? "Benar!"
                          : `Belum tepat — jawaban benar: ${String.fromCharCode(
                              65 + kunci.jawaban
                            )}`}
                      </p>
                      {kunci.pembahasan ? (
                        <p className={styles.feedbackTeks}>
                          {kunci.pembahasan}
                        </p>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}

          {pesan && !dinilai ? (
            <p className={styles.error} role="alert">
              {pesan}
            </p>
          ) : null}

          {!dinilai ? (
            <div className={styles.aksiBar}>
              <div className={styles.navBar}>
                <button
                  type="button"
                  className="btn btnSecondary"
                  onClick={() => setNomor((n) => Math.max(n - 1, 0))}
                  disabled={nomor === 0}
                >
                  <IconArrowLeft size={16} />
                  Sebelumnya
                </button>

                <div className={styles.navTengah}>
                  {nomor < soal.length - 1 ||
                  (!dinilai &&
                    jawaban[nomor] !== undefined &&
                    !cek[nomor]) ? (
                    <button
                      key="lanjut"
                      type="button"
                      className="btn btnPrimary"
                      onClick={() => {
                        if (
                          !dinilai &&
                          jawaban[nomor] !== undefined &&
                          !cek[nomor]
                        ) {
                          kunciJawaban(nomor);
                        } else {
                          setNomor((n) => Math.min(n + 1, soal.length - 1));
                        }
                      }}
                      disabled={
                        memeriksa ||
                        (!dinilai &&
                          jawaban[nomor] === undefined &&
                          sisaSekarang > 0)
                      }
                    >
                      Lanjut
                      <IconArrowRight size={16} />
                    </button>
                  ) : (
                    <button
                      key="periksa"
                      type="submit"
                      className="btn btnPrimary"
                      disabled={
                        !semuaDijawab ||
                        status === "menilai" ||
                        // Tunggu semua jawaban selesai diperiksa.
                        soal.some((_, i) => jawaban[i] !== undefined && !cek[i])
                      }
                    >
                      {status === "menilai" ? "Menilai..." : "Periksa jawaban"}
                    </button>
                  )}
                </div>
              </div>

              {jawaban[nomor] === undefined ? (
                <p className={styles.status}>
                  Pilih satu jawaban untuk melanjutkan.
                </p>
              ) : !semuaDijawab ? (
                <p className={styles.status}>
                  {jumlahDijawab} dari {soal.length} soal sudah dijawab.
                </p>
              ) : null}
            </div>
          ) : (
            <>
              {/* Setelah dinilai, satu soal tetap tampil; tombol ini menelusuri
                  pembahasan tiap soal. */}
              <div className={styles.aksiBar}>
                <div className={styles.navBar}>
                  <button
                    type="button"
                    className="btn btnSecondary"
                    onClick={() => setNomor((n) => Math.max(n - 1, 0))}
                    disabled={nomor === 0}
                  >
                    <IconArrowLeft size={16} />
                    Sebelumnya
                  </button>

                  <span className={styles.navPosisi}>
                    Soal {nomor + 1} / {soal.length}
                  </span>

                  <button
                    type="button"
                    className="btn btnSecondary"
                    onClick={() =>
                      setNomor((n) => Math.min(n + 1, soal.length - 1))
                    }
                    disabled={nomor >= soal.length - 1}
                  >
                    Lanjut
                    <IconArrowRight size={16} />
                  </button>
                </div>
              </div>

              <div className={styles.skor} aria-live="polite">
                <div
                  className={styles.skorRing}
                  style={{
                    "--nilai": persenSkor,
                    "--skor-warna":
                      persenSkor >= 80
                        ? "var(--color-success)"
                        : persenSkor >= 60
                          ? "var(--color-warning)"
                          : "var(--color-danger)",
                  }}
                  aria-hidden="true"
                >
                  <span className={styles.skorAngka}>
                    {skor?.benar ?? 0}
                    <small>/{skor?.total ?? soal.length}</small>
                  </span>
                </div>

                <div className={styles.skorInfo}>
                  {skor && memeAkhir(skor.benar) ? (
                    <div style={{ textAlign: "center", animation: "muncul 0.8s ease-out" }}>
                      {memeAkhir(skor.benar).gambar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={memeAkhir(skor.benar).gambar}
                          alt=""
                          style={{ maxHeight: 200, margin: "0 auto" }}
                        />
                      ) : (
                        <div style={{ fontSize: "3rem" }} aria-hidden="true">
                          {memeAkhir(skor.benar).emoji}
                        </div>
                      )}
                      <p style={{ fontWeight: 700 }}>{memeAkhir(skor.benar).teks}</p>
                    </div>
                  ) : null}
                  {hasil ? (
                    <p style={{ fontWeight: 700 }}>
                      ⭐ {hitungPoin(hasil, sisaSaatJawab).poin} poin · 🔥 Combo
                      terbaik x{hitungPoin(hasil, sisaSaatJawab).comboTerbaik}
                    </p>
                  ) : null}
                  <p className={styles.skorLabel}>
                    {persenSkor === 100
                      ? "Sempurna"
                      : persenSkor >= 80
                        ? "Hebat"
                        : persenSkor >= 60
                          ? "Bagus"
                          : "Ayo coba lagi"}
                  </p>
                  <p className={styles.skorMessage}>
                    {skor && skor.benar === skor.total
                      ? "Semua jawaban benar. Kerja bagus!"
                      : "Pelajari kembali materi lalu coba lagi."}
                  </p>
                  {tersimpan ? (
                    <p className={styles.status}>
                      <span className={styles.saved}>
                        <IconCheckCircle size={15} />
                        Nilai tercatat di papan skor materi ini.
                      </span>
                    </p>
                  ) : (
                    <p className={styles.status}>
                      Skor tidak tersimpan karena layanan nilai belum
                      dikonfigurasi.
                    </p>
                  )}

                  <div className={styles.aksi}>
                    <button
                      type="button"
                      className="btn btnSecondary btnSm"
                      onClick={aturUlang}
                    >
                      Ulangi
                    </button>
                    <button
                      type="button"
                      className="btn btnPrimary btnSm"
                      onClick={muatSoal}
                    >
                      Acak ulang soal
                    </button>
                  </div>
                </div>
              </div>

              <Peringkat data={peringkatKelas} satuan="benar" />

              {papanSkor ? (
                <div className={styles.papanSkor}>
                  <div className={styles.papanSkorHead}>
                    <p className={styles.papanSkorTitle}>
                      <IconTrophy size={17} />
                      Papan skor materi ini
                    </p>
                    {papanSkor.peringkat && papanSkor.totalPeserta > 0 ? (
                      <span className={styles.papanSkorPosisi}>
                        Peringkat kamu {papanSkor.peringkat} dari{" "}
                        {papanSkor.totalPeserta}
                      </span>
                    ) : null}
                  </div>

                  {papanSkor.daftar.length === 0 ? (
                    <p className={styles.papanSkorEmpty}>
                      Belum ada skor di papan. Nilaimu akan tampil setelah
                      tersimpan.
                    </p>
                  ) : (
                    <div className={styles.papanSkorScroll}>
                      <table
                        className={styles.papanSkorTable}
                        aria-label="Papan skor materi ini"
                      >
                        <thead>
                          <tr>
                            <th scope="col">#</th>
                            <th scope="col">Nama</th>
                            <th scope="col">Skor</th>
                            <th scope="col">Persen</th>
                          </tr>
                        </thead>
                        <tbody>
                          {papanSkor.daftar.map((item, index) => {
                            const milikSendiri =
                              String(item.nama ?? "")
                                .trim()
                                .toLowerCase() === nama.trim().toLowerCase();

                            return (
                              <tr
                                key={`${item.nama}-${index}`}
                                className={
                                  milikSendiri ? styles.papanSkorSaya : ""
                                }
                              >
                                <td className={styles.papanSkorNo}>
                                  {index + 1}
                                </td>
                                <th scope="row">
                                  {item.nama}
                                  {milikSendiri ? (
                                    <span className={styles.papanSkorBadge}>
                                      Kamu
                                    </span>
                                  ) : null}
                                </th>
                                <td>
                                  {item.skor}/{item.total}
                                </td>
                                <td>{item.persen}%</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ) : null}
            </>
          )}
        </form>
      ) : null}
    </section>
  );
}
