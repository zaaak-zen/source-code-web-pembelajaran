"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Aktor from "./Sprite";
import { TIM_BOS, DAFTAR_BOS } from "@/config/petarung";
import s from "./Game.module.css";
import TombolSuara from "./TombolSuara";
import Peringkat from "@/components/Peringkat/Peringkat";
import { aktifkanSuara, bunyi } from "@/lib/game/suara";

const HURUF = ["A", "B", "C", "D"];

function Nyawa({ label, isi, maks, wajah }) {
  return (
    <div>
      {wajah && <span className={s.wajah}>{wajah}</span>}
      <span>{label}: {isi}/{maks}</span>
      <div className={s.bar}><i style={{ width: `${(isi / maks) * 100}%` }} /></div>
    </div>
  );
}

// Duel dan Bos punya ruang sendiri, jadi bisa berjalan bersamaan.
export default function Arena(props) {
  const [mode, setMode] = useState("duel");
  const [kode, setKode] = useState("");
  const ganti = (m) => { setKode(""); setMode(m); };
  return <Ruang key={mode + kode} {...props} mode={mode} setMode={ganti} kode={kode} setKode={setKode} />;
}

function Ruang({ kelas, guru = false, materi = [], mode, setMode, kode, setKode }) {
  const [isian, setIsian] = useState("");
  const [d, setD] = useState(null);
  const [pesan, setPesan] = useState("");
  // Penolakan dari server ditahan 5 detik supaya sempat terbaca.
  const [tolak, setTolak] = useState("");
  useEffect(() => {
    if (!tolak) return;
    const t = setTimeout(() => setTolak(""), 5000);
    return () => clearTimeout(t);
  }, [tolak]);
  const [pilih, setPilih] = useState(materi[0]?.slug ?? "");

  const muat = useCallback(async () => {
    // Siswa belum boleh main sebelum membuat atau masuk room.
    if (!guru && !kode) return setD({ ruang: null });
    try {
      const res = await fetch(`/api/game?kelas=${kelas}&mode=${mode}&kode=${kode}${guru ? "&guru=1" : ""}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setD(null);
        return setPesan(data.error);
      }
      setD(data);
      setPesan("");
    } catch {
      setPesan("Koneksi terputus, mencoba lagi…");
    }
  }, [kelas, guru, mode, kode]);

  // Layar diperbarui sendiri setiap 1,5 detik.
  useEffect(() => {
    muat();
    const t = setInterval(muat, 1500);
    return () => clearInterval(t);
  }, [muat]);

  // Langkah gabung: "Ikut main" → pilih karakter → menunggu. Disimpan per ruang.
  const [ikut, setIkut] = useState(null);
  const [aksi, setAksi] = useState(null);
  const [milik, setMilik] = useState(null);
  const lama = useRef(null);
  const rantai = useRef(0);

  // Bandingkan nyawa dengan sebelumnya untuk memicu animasi serang.
  useEffect(() => {
    if (!d?.ruang) return;
    const kini = d.ruang.mode === "duel" ? d.duel.hp : [d.bos.kelas, d.bos.hp];
    const dulu = lama.current;
    lama.current = { id: d.ruang.id, hp: kini };
    if (!dulu || dulu.id !== d.ruang.id) return;
    const i = kini.findIndex((v, n) => v < dulu.hp[n]);
    if (i >= 0 && d.ruang.mode === "bos") rantai.current = i === 1 ? rantai.current + 1 : 0;
    if (i >= 0) setAksi({ kena: i, rusak: dulu.hp[i] - kini[i], k: Date.now() });
  }, [d]);
  useEffect(() => {
    if (!aksi) return;
    const t = setTimeout(() => setAksi(null), 1100);
    return () => clearTimeout(t);
  }, [aksi]);

  async function kirim(aksi, lain) {
    const res = await fetch("/api/game", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ aksi, kelas, mode, kode, ...lain }),
    });
    const hasil = await res.json();
    if (!res.ok) setTolak(hasil.error);
    else if (aksi === "jawab") setMilik({ kunci: `${d.ruang.id}-${d.ruang.nomor}`, i: lain.pilihan, benar: hasil.benar });
    if (res.ok && aksi === "jawab") bunyi(hasil.benar ? "benar" : "salah");
    muat();
    return res.ok ? hasil : null;
  }

  async function buatRoom() {
    const hasil = await kirim("room");
    if (hasil) setKode(hasil.kode);
  }
  async function joinRoom() {
    if (await kirim("cek", { kode: isian })) setKode(isian);
  }

  // Bunyi "pop" setiap ada pemain baru di ruang tunggu.
  const jumlahGabung = useRef(null);
  useEffect(() => {
    const kini = d?.daftar?.length ?? 0;
    if (d?.ruang?.nomor < 0 && jumlahGabung.current !== null && kini > jumlahGabung.current) bunyi("pop");
    jumlahGabung.current = kini;
  }, [d?.daftar?.length]);

  const r = d?.ruang;
  // Dipilih dari kode ruang, jadi semua HP melihat bos yang sama.
  const BOS = DAFTAR_BOS[[...(r?.id ?? "")].reduce((a, c) => a + c.charCodeAt(0), 0) % DAFTAR_BOS.length];
  // Hitungan 3-2-1 berjalan di HP sendiri supaya tidak ada angka yang terlewat.
  const [hitung, setHitung] = useState(null);
  const batas = useRef(0);
  useEffect(() => {
    if (r?.nomor < 0 && d.mulaiDalam > 0 && d.daftar.length) batas.current = Date.now() + d.mulaiDalam * 1000;
    else if (r?.nomor !== -1) batas.current = 0;
  }, [d]);
  useEffect(() => {
    const t = setInterval(() => {
      if (!batas.current) return setHitung(null);
      const n = Math.ceil((batas.current - Date.now()) / 1000);
      setHitung(n >= 1 && n <= 3 ? n : null);
    }, 200);
    return () => clearInterval(t);
  }, []);
  const [mulai, setMulai] = useState(false);
  useEffect(() => {
    if (r?.nomor !== 0) return;
    setMulai(true);
    const t = setTimeout(() => setMulai(false), 1200);
    return () => { clearTimeout(t); setMulai(false); };
  }, [r?.id, r?.nomor]);
  const punyaku = r && milik?.kunci === `${r.id}-${r.nomor}` ? milik : null;
  const bosMati = d?.bos?.hp === 0;
  const kalah = d?.bos?.kelas === 0;
  const [merah, biru] = d?.duel?.hp ?? [100, 100];
  const ko = merah === 0 || biru === 0;
  const tamat = r && (r.selesai || (r.mode === "bos" ? bosMati || kalah : ko));
  const juara = merah === biru ? "SERI!" : merah > biru ? "TIM MERAH MENANG!" : "TIM BIRU MENANG!";

  // Begitu permainan tamat, layar digulung ke papan skor.
  const papan = useRef(null);
  useEffect(() => {
    if (tamat) papan.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [r?.id, Boolean(tamat)]);
  const skorGame = <ol className={s.skor}>{d?.peringkat?.map(([nama, skor]) => <li key={nama}>{nama}: {skor}</li>)}</ol>;

  // Suara serangan mengikuti gerakan karakter.
  useEffect(() => {
    if (!aksi) return;
    // Di Bos Kuis, kena === 0 berarti bos yang menyerang kelas.
    if (r?.mode === "bos" && aksi.kena === 0) {
      // Serangan bos: bunyi hantaman, ditambah teriakan khasnya (Raja Iblis tidak punya).
      bunyi(BOS.hantam ?? "bosSerang", BOS.hantam ? 1 : BOS.nada, 1.8);
      if (BOS.suara) bunyi(BOS.suara, 1, 1.5);
      return;
    }
    // Suara senjata: milik perebut soal (duel), atau karakter sendiri.
    const penyerang = d.daftar.find((p) => p.nama === (d.duel.penyerang ?? d.aku?.nama));
    bunyi(TIM_BOS[penyerang?.karakter]?.suara ?? (r?.nomor % 2 ? "serang2" : "serang"), 1, 1.5);
    if (r?.mode === "bos" && aksi.kena === 1) bunyi("kenaBos", BOS.nada);
    else bunyi("kena");
    if (r?.mode === "bos" && rantai.current >= 3 && aksi.kena === 1) bunyi("serentak");
  }, [aksi?.k]);

  // Suara saat ronde baru, bos muncul, dan permainan tamat.
  useEffect(() => {
    if (!r) return;
    if (tamat) {
      bunyi("ko");
      const t = setTimeout(() => bunyi(r.mode === "bos" && !bosMati ? "kalah" : "menang"), 1200);
      return () => clearTimeout(t);
    }
    if (r.nomor < 0 && r.mode === "bos") BOS.suara ? bunyi(BOS.suara) : bunyi("bos", BOS.nada);
    else bunyi("ronde");
  }, [r?.id, r?.nomor, Boolean(tamat)]);

  // Detak 5 detik terakhir.
  useEffect(() => {
    if (d?.soal && d.sisa > 0 && d.sisa <= 5) bunyi("detik");
  }, [d?.sisa]);

  // Selama pemain mengerjakan soal, semua tombol keluar disembunyikan.
  const sedangMain = !guru && d?.aku?.gabung && r?.nomor >= 0 && !tamat;

  const satuLawanSatu = mode === "duel" && kode && kode !== "GURU";
  const penuh = satuLawanSatu && d?.daftar?.length >= 2;

  return (
    <div className={`${s.arena} ${!guru || r ? s.penuh : ""}`} onPointerDown={aktifkanSuara}>
      {!guru && !sedangMain && <a className={s.keluar} href={`/smk/${kelas}`}>← Keluar</a>}
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap" />
      <TombolSuara />
      {pesan && <p role="alert">{pesan}</p>}
      {tolak && <p role="alert" className={s.tengah}>{tolak}</p>}
      {!d && !pesan && <p>Memuat…</p>}

      {!sedangMain && <div className={s.menu}>
        {[["duel", "Kuis Duel"], ["bos", "Bos Kuis"]].map(([m, nama]) => (
          <button key={m} type="button" className={s.tombol} aria-pressed={mode === m} onClick={() => setMode(m)}>{nama}</button>
        ))}
      </div>}
      {!guru && !sedangMain && (
        <div className={s.menu}>
          {kode ? (
            <>
              <b>Kode room: {kode}</b>
              <button type="button" className={s.tombol} onClick={() => setKode("")}>Keluar room</button>
            </>
          ) : (
            <>
              <button type="button" className={s.tombol} onClick={buatRoom}>Buat room</button>
              <input aria-label="Kode room" placeholder="KODE" size={6} maxLength={4} value={isian} onChange={(e) => setIsian(e.target.value.toUpperCase())} />
              <button type="button" className={s.tombol} disabled={isian.length !== 4} onClick={joinRoom}>Join</button>
            </>
          )}
        </div>
      )}
      {d && !r && <p className={s.tengah}>{kode ? "Room ini sudah ditutup." : guru ? "Belum ada soal kuis untuk kelas ini." : "Buat room atau masukkan kode room untuk mulai bermain."}</p>}

      {r && (
        <>
          <h2>{r.mode === "duel" ? "Kuis Duel" : "Bos Kuis"}</h2>
          <p>{d.pemain} pemain{!guru && d.aku?.gabung && ` · skormu ${d.aku.skor}`}</p>

          {tamat && (
            <div ref={papan} className={s.papan}>
              <p className={s.hasil}>{r.mode === "duel" ? juara : bosMati ? "KELAS MENANG!" : "GAME OVER"}</p>
              {r.mode === "duel" && skorGame}
            </div>
          )}

          {(() => {
            const bos = r.mode === "bos";
            const sisaBos = d.bos.hp / d.bos.maks;
            const fase = sisaBos > 0.66 ? 1 : sisaBos > 0.33 ? 2 : 3;
            // 0 = kiri (merah / kelas), 1 = kanan (biru / bos)
            const jumlah = Math.min(5, Math.max(3, d.pemain));
            const habis = (i) => (bos ? (i ? bosMati : kalah) : d.duel.hp[i] === 0);
            const gerak = (i, serang = true) =>
              habis(i) ? "kalah" : aksi?.kena === i ? "kena" : aksi && serang ? (r.nomor % 2 ? "serang2" : "serang") : "idle";
            const maju = (i) => (aksi && aksi.kena !== i ? (i ? s.serangKiri : s.serang) : aksi ? s.kena : "");
            // Duel 1 lawan 1: tiap sisi memakai karakter dan nama siswanya sendiri.
            const solo = (sisi) => (satuLawanSatu ? d.daftar.find((p) => p.tim === sisi) : null);
            const petarung = (sisi, asli) => {
              if (solo(sisi)) return TIM_BOS[solo(sisi).karakter] ?? { sprite: asli };
              return !guru && d.aku?.gabung && d.aku.tim === sisi ? TIM_BOS[d.aku.karakter] : { sprite: asli };
            };
            const bersama = bos && rantai.current >= 3;
            const giliran = r.nomor % jumlah;
            // Karakter sendiri ditaruh paling depan.
            const regu = [...d.daftar].sort((a, b) => (b.nama === d.aku?.nama) - (a.nama === d.aku?.nama));
            const label = (nama, i = 0) => nama && <span className={s.nama} data-baris={i % 3}>{nama.split(" ")[0]}</span>;
            const namaDuel = (sisi) => label(solo(sisi)?.nama ?? (satuLawanSatu ? "Menunggu lawan" : !guru && d.aku?.gabung && d.aku.tim === sisi ? d.aku.nama : sisi ? "TIM BIRU" : "TIM MERAH"));
            return (
              <div key={r.id} className={`${s.panggung} ${bos ? s.gua : ""} ${aksi ? s.guncang : ""}`}>
                <div className={s.hud}>
                  {bos ? (
                    <Nyawa label="KELAS" isi={d.bos.kelas} maks={d.bos.maksKelas} wajah={<Aktor sprite="ronin" />} />
                  ) : (
                    <Nyawa label={satuLawanSatu ? (solo(0)?.nama ?? "Menunggu") : `MERAH x${d.duel.anggota[0]}`} isi={d.duel.hp[0]} maks={100} wajah={<Aktor sprite="ronin" />} />
                  )}
                  <b key={d.sisa} className={`${s.waktu} ${d.soal && d.sisa <= 5 ? s.genting : ""}`}>{d.soal ? d.sisa : "VS"}</b>
                  {bos ? (
                    <Nyawa label={BOS.nama} isi={d.bos.hp} maks={d.bos.maks} wajah={<Aktor sprite={BOS.sprite} warna={BOS.warna} arah={-1} />} />
                  ) : (
                    <Nyawa label={satuLawanSatu ? (solo(1)?.nama ?? "Menunggu") : `BIRU x${d.duel.anggota[1]}`} isi={d.duel.hp[1]} maks={100} wajah={<Aktor sprite="kenji" />} />
                  )}
                </div>
                {bos && (
                  <p className={s.fase}>
                    FASE {fase}{fase === 3 && " - MENGAMUK"}
                    <meter min="0" max="1" value={1 - sisaBos} aria-label="Rage" />
                  </p>
                )}
                {!bos && d.duel.combo.map((c, i) => c > 1 && <b key={`${i}-${c}`} className={s.combo} data-sisi={i}>COMBO x{c}</b>)}
                <div className={s.lawan}>
                  {bos ? (
                    <div className={s.regu}>
                      {Array.from({ length: jumlah }, (_, i) => TIM_BOS[regu[i]?.karakter] ?? TIM_BOS[i % TIM_BOS.length]).map((f, i) => {
                        const ikut = bersama || i === giliran;
                        return (
                          <div key={`${i}-${aksi?.k}`} className={ikut ? maju(0) : ""} style={{ left: `${(jumlah - 1 - i) * (60 / (jumlah - 1))}%`, zIndex: 9 - i }}>
                            <Aktor sprite={f.sprite} warna={f.warna} gerak={gerak(0, ikut)} jeda={aksi ? 0 : i * -0.2} />
                            {label(regu[i]?.nama, i)}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div key={`a${aksi?.k}`} className={maju(0)}><Aktor {...petarung(0, "ronin")} gerak={gerak(0)} />{namaDuel(0)}</div>
                  )}
                  <div key={`z${aksi?.k}`} style={bos ? { "--besar": BOS.besar ?? 1 } : undefined} className={`${maju(1)} ${bos ? s.raja : ""} ${bos && fase === 2 ? s.marah : ""} ${bos && fase === 3 ? s.amuk : ""}`}>
                    {bos ? <Aktor sprite={BOS.sprite} warna={BOS.warna} arah={-1} gerak={gerak(1)} /> : <Aktor {...petarung(1, "kenji")} arah={-1} gerak={gerak(1)} />}
                    {!bos && namaDuel(1)}
                  </div>
                  {(hitung || mulai) && <b key={hitung ?? "mulai"} className={s.hitung}>{hitung ?? "MULAI!"}</b>}
                  {bersama && aksi?.kena === 1 && <b key={aksi.k} className={s.serentak}>TEAM ATTACK!</b>}
                  {aksi && (
                    <>
                      <i key={`e${aksi.k}`} className={s.tebas} data-kena={aksi.kena} data-senjata={bos && aksi.kena === 0 ? BOS.efek : "samurai"} style={bos && aksi.kena === 0 ? { filter: BOS.warnaEfek } : undefined} />
                      <b key={`n${aksi.k}`} className={s.angka} data-sisi={aksi.kena}>-{aksi.rusak}</b>
                    </>
                  )}
                  <b key={`${r.nomor}-${tamat}`} className={s.ronde}>
                    {tamat ? "K.O.!" : r.nomor < 0 ? (bos ? "BOS MUNCUL!" : "SIAP?") : `RONDE ${r.nomor + 1}`}
                  </b>
                </div>
                {!bos && d.duel.penyerang && <p>{d.duel.penyerang} merebut soal!</p>}
                {!guru && !bos && d.aku?.gabung && <p>Kamu TIM {d.aku.tim ? "BIRU" : "MERAH"}</p>}
              </div>
            );
          })()}

          {r.nomor < 0 && (
            <p className={s.hasil}>{d.mulaiDalam ? `Mulai dalam ${d.mulaiDalam} detik` : satuLawanSatu ? "Menunggu lawan… bagikan kode room ke temanmu" : "Menunggu pemain…"}</p>
          )}

          {!guru && !tamat && penuh && !d.aku?.gabung && <p className={s.tengah}>Room sudah penuh.</p>}

          {!guru && !tamat && !penuh && !d.aku?.gabung && ikut !== r.id && (
            <div className={s.tengah}>
              <button type="button" className={s.tombol} onClick={() => setIkut(r.id)}>Ikut main</button>
            </div>
          )}

          {!guru && !tamat && !penuh && !d.aku?.gabung && ikut === r.id && (
            <div className={s.tengah}>
              <p>Pilih karaktermu:</p>
              <div className={s.karakter}>
                {TIM_BOS.map((f, i) => (
                  <button key={i} type="button" aria-label={`Karakter ${i + 1}`} onClick={() => kirim("gabung", { karakter: i })}>
                    <span className={s.wajah}><Aktor sprite={f.sprite} warna={f.warna} /></span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {r.nomor < 0 && !guru && d.aku?.gabung && (
            <p className={s.tengah}>Kamu sudah gabung. Menunggu permainan dimulai…</p>
          )}

          {r.nomor < 0 && (
            <ul className={s.daftar} aria-label="Pemain yang sudah gabung">
              {d.daftar.map((p) => {
                const f = TIM_BOS[p.karakter] ?? TIM_BOS[0];
                return (
                  <li key={p.nama}>
                    <span className={s.wajah}><Aktor sprite={f.sprite} warna={f.warna} /></span>
                    {p.nama}
                  </li>
                );
              })}
            </ul>
          )}

          {!tamat && d.soal && (
            <>
              <p>Soal {r.nomor + 1}/{r.jumlah} · Waktu {d.sisa} detik</p>
              <h3 key={r.nomor} className={s.soal}>{d.soal.pertanyaan}</h3>
              <div className={s.pilihan}>
                {d.soal.pilihan.map((p, i) => (
                  <button
                    key={`${r.nomor}-${i}`}
                    data-warna={i}
                    className={[
                      d.soal.jawaban === i || (punyaku?.i === i && punyaku.benar) ? s.tepat : "",
                      punyaku?.i === i && !punyaku.benar ? s.meleset : "",
                      d.soal.jawaban !== null && d.soal.jawaban !== i ? s.redup : "",
                    ].join(" ")}
                    disabled={guru || !d.sisa || !d.aku?.gabung || d.aku.sudah}
                    onClick={() => kirim("jawab", { pilihan: i })}
                  >
                    <kbd>{HURUF[i]}</kbd> {p}
                  </button>
                ))}
              </div>
              {!guru && d.aku?.sudah && d.sisa > 0 && <p>Jawaban terkirim. Menunggu pemain lain…</p>}
            </>
          )}

          {r.mode === "duel" && !d.sisa && !tamat && skorGame}

          {tamat && !guru && d.aku?.gabung && (
            <div className={s.tengah}>
              <button type="button" className={s.tombol} disabled={d.setuju.includes(d.aku.nama)} onClick={() => kirim("ulang")}>
                {d.setuju.includes(d.aku.nama) ? "Menunggu yang lain…" : "Main lagi"}
              </button>
              <p>{d.setuju.length}/{d.daftar.length} pemain setuju</p>
            </div>
          )}

          {guru && <p className={s.tengah}>Siswa bisa join room ini dengan kode GURU.</p>}
          {guru && (
            <div className={s.tengah}>
              <label>Materi{" "}
                <select value={pilih} onChange={(e) => setPilih(e.target.value)}>
                  {materi.map((m) => <option key={m.slug} value={m.slug}>{m.judul}</option>)}
                </select>
              </label>
              <button type="button" className={s.tombol} onClick={() => kirim("buat", { materi: pilih })}>Buat game baru</button>
            </div>
          )}
        </>
      )}

      {(r?.nomor < 0 || tamat) && <Peringkat data={d.peringkatKelas} satuan="poin" />}
    </div>
  );
}
