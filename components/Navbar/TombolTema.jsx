"use client";

import styles from "./TombolTema.module.css";

/* Ganti terang/gelap. Pilihan diingat di perangkat ini. */
export default function TombolTema() {
  function ganti(e) {
    const akar = document.documentElement;
    const baru = akar.dataset.theme === "gelap" ? "terang" : "gelap";
    const terapkan = () => (akar.dataset.theme = baru);
    // Tema baru menyebar melingkar dari tombol. Browser lama langsung berganti.
    if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      terapkan();
    } else {
      const k = e.currentTarget.getBoundingClientRect();
      const x = k.left + k.width / 2;
      const y = k.top + k.height / 2;
      const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      document.startViewTransition(terapkan).ready.then(() => {
        akar.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
          { duration: 700, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" }
        );
      }).catch(() => {});
    }
    try {
      localStorage.setItem("tema", baru);
    } catch {
      // Tidak bisa diingat, tema tetap berganti.
    }
  }

  return (
    <button type="button" className={styles.tombol} onClick={ganti} aria-label="Ganti mode terang atau gelap">
      <svg className={styles.bulan} viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
      </svg>
      <svg className={styles.matahari} viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    </button>
  );
}
