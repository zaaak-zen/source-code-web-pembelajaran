/*
 * QR absensi
 *
 * Kode di dalam QR berganti tiap 5 menit. Kode dihitung dari KUIS_SECRET,
 * kelas, dan jam, jadi tidak perlu disimpan di database. Setelah pindaian sah,
 * perangkat mendapat "karcis" (cookie) 5 menit untuk mengisi absensi.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const PUTARAN_DETIK = 5 * 60;
const TOLERANSI_DETIK = 30; // kode lama masih diterima sebentar
export const MASA_KARCIS_DETIK = 5 * 60;
export const NAMA_COOKIE_QR = "karcis_qr";

function tanda(pesan) {
  const rahasia = process.env.KUIS_SECRET;
  if (!rahasia) return null;
  return createHmac("sha256", rahasia).update(pesan).digest("hex");
}

function sama(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

const putaran = () => Math.floor(Date.now() / (PUTARAN_DETIK * 1000));

export function kodeQr(kelas, nomor = putaran()) {
  return tanda(`qr-absen:${kelas}:${nomor}`)?.slice(0, 24) ?? null;
}

/** Kode putaran ini atau sebelumnya (untuk yang memindai saat QR berganti). */
export function kodeQrSah(kelas, kode) {
  const lewat = (Date.now() / 1000) % PUTARAN_DETIK;
  const daftar = lewat < TOLERANSI_DETIK ? [0, 1] : [0];

  return daftar.some((mundur) => {
    const harapan = kodeQr(kelas, putaran() - mundur);
    return Boolean(harapan) && sama(kode, harapan);
  });
}

export function buatKarcis(kelas) {
  const habis = Date.now() + MASA_KARCIS_DETIK * 1000;
  const sidik = tanda(`karcis-qr:${kelas}:${habis}`);
  return sidik ? `${kelas}.${habis}.${sidik}` : null;
}

export async function punyaKarcisQr(kelas) {
  const [slug, habis, sidik] = ((await cookies()).get(NAMA_COOKIE_QR)?.value ?? "").split(".");
  if (slug !== kelas || !(Number(habis) > Date.now())) return false;
  const harapan = tanda(`karcis-qr:${slug}:${habis}`);
  return Boolean(harapan) && sama(sidik, harapan);
}
