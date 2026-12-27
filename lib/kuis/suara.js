/* Pemutar suara meme. Dipakai di browser saja. */
import { bacaBisu } from "@/lib/game/suara";
let konteks;

/* Panggil saat siswa mengetuk layar, supaya HP mengizinkan suara. */
export function bukaSuara() {
  const Jenis = window.AudioContext || window.webkitAudioContext;
  if (!Jenis) return;
  konteks ??= new Jenis();
  konteks.resume();
}

export async function putarSuara(alamat) {
  if (!konteks || !alamat || bacaBisu()) return;

  try {
    const berkas = await fetch(alamat);
    if (!berkas.ok) return; // file belum ditaruh: diam saja
    const sumber = konteks.createBufferSource();
    sumber.buffer = await konteks.decodeAudioData(await berkas.arrayBuffer());
    sumber.connect(konteks.destination);
    sumber.start();
  } catch {
    // Suara hanya hiasan; kuis tetap jalan.
  }
}
