"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/* Memuat ulang data halaman tiap 5 detik supaya QR selalu baru. */
export default function SegarkanQr() {
  const router = useRouter();

  useEffect(() => {
    const jeda = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(jeda);
  }, [router]);

  return null;
}
