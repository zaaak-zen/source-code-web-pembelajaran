/*
 * Efek suara game, diputar dari rekaman di public/sfx/.
 * Sumber: SFX Kit by Wyzowl (lisensi CC0, bebas dipakai).
 * Suara khas bos (bos-*.mp3) dari Mixkit.
 * Mau ganti suara? Timpa file mp3 dengan nama yang sama.
 */
const DAFTAR = ["serang", "serang2", "kena", "kenaBos", "serentak", "bos", "bosSerang", "ronde", "pop", "detik", "benar", "salah", "ko", "menang", "kalah", "bos-minotaur", "bos-penjaga-es", "bos-penyihir-api", "bos-penyihir-gelap"];
let ctx, keluaran;
const rekaman = {};

async function ambil(nama) {
  try {
    const res = await fetch(`/sfx/${nama}.mp3`);
    if (!res.ok) return null;
    return await ctx.decodeAudioData(await res.arrayBuffer());
  } catch {
    return null;
  }
}

/* Browser baru mengizinkan suara setelah layar diketuk. */
export function aktifkanSuara() {
  const Jenis = window.AudioContext || window.webkitAudioContext;
  if (!Jenis) return;
  if (!ctx) {
    ctx = new Jenis();
    // Volume dikecilkan supaya suara yang menumpuk tidak pecah di speaker HP.
    keluaran = ctx.createGain();
    keluaran.gain.value = 0.6;
    keluaran.connect(ctx.destination);
    // Semua suara dimuat di awal supaya tidak telat saat dibunyikan.
    DAFTAR.forEach((n) => (rekaman[n] = ambil(n)));
  }
  ctx.resume();
}

// nada: di bawah 1 = lebih berat, di atas 1 = lebih nyaring.
export async function bunyi(nama, nada = 1) {
  if (!ctx) return;
  const isi = await rekaman[nama];
  if (!isi) return;
  const s = ctx.createBufferSource();
  s.buffer = isi;
  s.playbackRate.value = nada;
  s.connect(keluaran);
  s.start(ctx.currentTime + (nama.startsWith("kena") ? 0.3 : 0));
}
