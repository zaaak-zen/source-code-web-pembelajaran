import meme from "@/config/meme";

/* Pilih meme acak dan posisi acak di layar. */
export function memeAcak(jenis) {
  const daftar = meme[jenis];
  return {
    ...daftar[Math.floor(Math.random() * daftar.length)],
    atas: 20 + Math.random() * 40,
    kiri: 25 + Math.random() * 50,
    miring: Math.random() * 16 - 8,
  };
}

/* Meme akhir: syarat `benar` terbesar yang tercapai. */
export function memeAkhir(jumlahBenar) {
  return meme.akhir.filter((item) => item.benar <= jumlahBenar).pop();
}

export default function MemeLayar({ isi }) {
  if (!isi) return null;

  return (
    <div
      role="status"
      style={{
        position: "fixed",
        top: `${isi.atas}%`,
        left: `${isi.kiri}%`,
        transform: `translate(-50%, -50%) rotate(${isi.miring}deg)`,
        zIndex: 1000,
        pointerEvents: "none",
        width: "min(240px, 70vw)",
        padding: "1rem",
        textAlign: "center",
        background: "#fff",
        color: "#111",
        border: "3px solid #111",
        borderRadius: 16,
      }}
    >
      {isi.gambar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={isi.gambar} alt="" style={{ maxHeight: 160, margin: "0 auto" }} />
      ) : (
        <div style={{ fontSize: "3rem" }} aria-hidden="true">{isi.emoji}</div>
      )}
      <p style={{ fontWeight: 700, color: "#111" }}>{isi.teks}</p>
    </div>
  );
}
