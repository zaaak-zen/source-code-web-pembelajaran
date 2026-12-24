import { NextResponse } from "next/server";
import { kelasTerdaftar } from "@/lib/kelas/akses";
import {
  MASA_KARCIS_DETIK,
  NAMA_COOKIE_QR,
  buatKarcis,
  kodeQrSah,
} from "@/lib/kelas/qr";

export const dynamic = "force-dynamic";

/* Tujuan QR: periksa kode, beri karcis, lalu buka halaman absen. */
export async function GET(request) {
  const url = new URL(request.url);
  const kelas = url.searchParams.get("kelas") ?? "";
  const kode = url.searchParams.get("kode") ?? "";

  // Lokasi relatif, supaya tetap benar di belakang proxy.
  const alihkan = (lokasi) =>
    new NextResponse(null, { status: 307, headers: { Location: lokasi } });

  if (!kelasTerdaftar(kelas)) return alihkan("/smk");

  const karcis = kodeQrSah(kelas, kode) ? buatKarcis(kelas) : null;
  if (!karcis) return alihkan(`/smk/${kelas}/absen?galat=qr`);

  const respons = alihkan(`/smk/${kelas}/absen`);
  respons.cookies.set(NAMA_COOKIE_QR, karcis, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MASA_KARCIS_DETIK,
  });
  return respons;
}
