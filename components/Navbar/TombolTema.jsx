"use client";

/* Ganti terang/gelap. Pilihan diingat di perangkat ini. */
export default function TombolTema() {
  function ganti() {
    const akar = document.documentElement;
    const baru = akar.dataset.theme === "gelap" ? "terang" : "gelap";
    akar.dataset.theme = baru;
    try {
      localStorage.setItem("tema", baru);
    } catch {
      // Tidak bisa diingat, tema tetap berganti.
    }
  }

  return (
    <button type="button" className="btn btnGhost btnSm" onClick={ganti} aria-label="Ganti mode terang atau gelap">
      🌓
    </button>
  );
}
