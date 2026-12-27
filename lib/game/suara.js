/* Efek suara game. Dibuat langsung oleh browser, jadi tidak perlu file mp3. */
let ctx;
let bisu = false;

/* Browser baru mengizinkan suara setelah layar diketuk. */
export function aktifkanSuara() {
  const Jenis = window.AudioContext || window.webkitAudioContext;
  if (!Jenis) return;
  ctx ??= new Jenis();
  ctx.resume();
}

export function aturBisu(nilai) {
  bisu = nilai;
}

// Satu nada yang bergeser dari frekuensi "dari" ke "ke".
function nada(dari, ke, lama, mulai = 0, bentuk = "square", keras = 0.12) {
  const t = ctx.currentTime + mulai;
  const sumber = ctx.createOscillator();
  const volume = ctx.createGain();
  sumber.type = bentuk;
  sumber.frequency.setValueAtTime(dari, t);
  sumber.frequency.exponentialRampToValueAtTime(ke, t + lama);
  volume.gain.setValueAtTime(keras, t);
  volume.gain.exponentialRampToValueAtTime(0.001, t + lama);
  sumber.connect(volume).connect(ctx.destination);
  sumber.start(t);
  sumber.stop(t + lama);
}

const deret = (daftar, jarak, lama, bentuk) =>
  daftar.forEach((f, i) => nada(f, f, lama, i * jarak, bentuk));

const SUARA = {
  serang: () => nada(200, 900, 0.18, 0, "sawtooth"), // tebasan
  serang2: () => { nada(300, 1200, 0.12, 0, "sawtooth"); nada(400, 1400, 0.12, 0.14, "sawtooth"); },
  kena: () => nada(180, 40, 0.25, 0.35, "square", 0.25), // pukulan, menyusul tebasan
  serentak: () => deret([392, 523, 659, 784], 0.07, 0.2, "sawtooth"),
  bos: () => { nada(110, 55, 0.9, 0, "sawtooth", 0.25); nada(116, 58, 0.9, 0, "sawtooth", 0.2); },
  ronde: () => deret([523, 784], 0.12, 0.14),
  detik: () => nada(1000, 1000, 0.06),
  benar: () => deret([660, 880, 1320], 0.08, 0.12, "triangle"),
  salah: () => nada(220, 110, 0.35, 0, "sawtooth"),
  ko: () => nada(500, 50, 0.7, 0.3, "square", 0.25),
  menang: () => deret([523, 659, 784, 1047, 784, 1047], 0.16, 0.22),
  kalah: () => deret([392, 330, 262, 196], 0.28, 0.35, "triangle"),
};

export function bunyi(nama) {
  if (!ctx || bisu) return;
  SUARA[nama]?.();
}
