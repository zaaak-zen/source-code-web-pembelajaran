"use client";

import { useEffect } from "react";

const SASARAN = ".sectionHead, .videoFrame, .stepCard, .featureCard, .profileCard, .profileList, .visionBox, .ctaBand, .creatorCard";

// Bagian beranda muncul sekali saat pertama kali terlihat di layar.
// Hanya yang masih di bawah layar yang disembunyikan, jadi tidak berkedip,
// dan kalau JavaScript gagal semua konten tetap tampil.
export default function Muncul() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const elemen = [...document.querySelectorAll(SASARAN)].filter((el) => el.getBoundingClientRect().top > window.innerHeight);
    const bersihkan = (el) => {
      el.classList.remove("belumMuncul", "sedangMuncul");
      el.style.removeProperty("--urutan");
    };
    const pengamat = new IntersectionObserver((daftar) => {
      daftar.filter((d) => d.isIntersecting).forEach((d, i) => {
        const el = d.target;
        pengamat.unobserve(el);
        el.style.setProperty("--urutan", i);
        el.classList.add("sedangMuncul");
        el.classList.remove("belumMuncul");
        el.addEventListener("animationend", (e) => e.target === el && bersihkan(el));
      });
    }, { rootMargin: "0px 0px -18% 0px" });
    elemen.forEach((el) => {
      el.classList.add("belumMuncul");
      pengamat.observe(el);
    });
    return () => {
      pengamat.disconnect();
      elemen.forEach(bersihkan);
    };
  }, []);
  return null;
}
