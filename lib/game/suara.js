/*
 * Efek suara game, dibuat langsung oleh browser.
 * Punya rekaman sendiri? Taruh di public/sfx/<nama>.mp3 (contoh: kena.mp3),
 * maka rekaman itu yang diputar.
 */
let ctx, keluaran, gema, desis;
const rekaman = {};

/* Browser baru mengizinkan suara setelah layar diketuk. */
export function aktifkanSuara() {
  const Jenis = window.AudioContext || window.webkitAudioContext;
  if (!Jenis) return;
  if (!ctx) {
    ctx = new Jenis();
    // Peredam supaya suara yang menumpuk tidak pecah.
    keluaran = ctx.createDynamicsCompressor();
    keluaran.connect(ctx.destination);
    // Gema ruangan pendek, supaya tidak terdengar kering.
    const pantulan = ctx.createBuffer(2, ctx.sampleRate, ctx.sampleRate);
    for (let k = 0; k < 2; k++) {
      const d = pantulan.getChannelData(k);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 4;
    }
    gema = ctx.createConvolver();
    gema.buffer = pantulan;
    const volumeGema = ctx.createGain();
    volumeGema.gain.value = 0.25;
    gema.connect(volumeGema).connect(keluaran);
    // Bahan "desis" untuk tebasan dan benturan.
    desis = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = desis.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  ctx.resume();
}

// Volume naik halus lalu memudar, kemudian dikirim ke speaker dan gema.
function amplop(asal, t, lama, keras, naik) {
  const v = ctx.createGain();
  v.gain.setValueAtTime(0.001, t);
  v.gain.exponentialRampToValueAtTime(keras, t + naik);
  v.gain.exponentialRampToValueAtTime(0.001, t + lama);
  asal.connect(v);
  v.connect(keluaran);
  v.connect(gema);
}

function nada(dari, ke, lama, mulai = 0, { bentuk = "sine", keras = 0.2, naik = 0.01, saring } = {}) {
  const t = ctx.currentTime + mulai;
  const o = ctx.createOscillator();
  o.type = bentuk;
  o.frequency.setValueAtTime(dari, t);
  o.frequency.exponentialRampToValueAtTime(ke, t + lama);
  let asal = o;
  if (saring) {
    const f = ctx.createBiquadFilter();
    f.frequency.value = saring;
    asal = o.connect(f);
  }
  amplop(asal, t, lama, keras, naik);
  o.start(t);
  o.stop(t + lama);
}

function angin(dari, ke, lama, mulai = 0, { jenis = "bandpass", keras = 0.5, naik = lama / 2 } = {}) {
  const t = ctx.currentTime + mulai;
  const s = ctx.createBufferSource();
  s.buffer = desis;
  const f = ctx.createBiquadFilter();
  f.type = jenis;
  f.frequency.setValueAtTime(dari, t);
  f.frequency.exponentialRampToValueAtTime(ke, t + lama);
  amplop(s.connect(f), t, lama, keras, naik);
  s.start(t);
  s.stop(t + lama);
}

// Lonceng: nada utama ditambah dua nada tipis di atasnya.
function lonceng(f, mulai = 0, lama = 0.6) {
  nada(f, f, lama, mulai, { keras: 0.18 });
  nada(f * 2, f * 2, lama * 0.6, mulai, { keras: 0.06 });
  nada(f * 3, f * 3, lama * 0.3, mulai, { keras: 0.03 });
}

// Terompet: dua gelombang sedikit beda nada, lalu dilembutkan.
function terompet(f, mulai, lama) {
  for (const x of [f, f * 1.006]) nada(x, x, lama, mulai, { bentuk: "sawtooth", keras: 0.09, naik: 0.04, saring: 2200 });
}

// Benturan: dentum rendah ditambah bunyi "plak".
function hantam(mulai, keras = 0.7) {
  nada(150, 40, 0.3, mulai, { keras, naik: 0.005 });
  angin(3000, 300, 0.15, mulai, { jenis: "lowpass", keras, naik: 0.005 });
}

const tebas = (mulai = 0) => angin(500, 4000, 0.22, mulai, { keras: 0.7 });

const SUARA = {
  serang: () => tebas(),
  serang2: () => { tebas(); tebas(0.13); },
  kena: () => hantam(0.3),
  serentak: () => { [0, 0.09, 0.18].forEach((w) => { tebas(w); hantam(w + 0.2, 0.5); }); },
  bos: () => {
    nada(90, 45, 1.4, 0, { bentuk: "sawtooth", keras: 0.3, naik: 0.3, saring: 400 });
    angin(300, 80, 1.4, 0, { jenis: "lowpass", keras: 0.8 });
  },
  ronde: () => { lonceng(784, 0, 0.5); lonceng(1175, 0.12, 0.8); },
  detik: () => nada(900, 700, 0.07, 0, { keras: 0.25, naik: 0.003 }), // "tok" kayu
  benar: () => [1047, 1319, 1568].forEach((f, i) => lonceng(f, i * 0.08)),
  salah: () => [196, 147].forEach((f, i) => nada(f, f * 0.95, 0.25, i * 0.18, { bentuk: "triangle", keras: 0.3 })),
  ko: () => { hantam(0.3, 0.9); angin(1500, 60, 1, 0.3, { jenis: "lowpass", keras: 0.6, naik: 0.01 }); },
  menang: () => [[523, 0, 0.2], [659, 0.15, 0.2], [784, 0.3, 0.2], [1047, 0.45, 0.9], [784, 0.45, 0.9]].forEach((n) => terompet(...n)),
  kalah: () => [[392, 0, 0.35], [370, 0.35, 0.35], [349, 0.7, 0.35], [330, 1.05, 1]].forEach((n) => terompet(...n)),
};

async function ambil(nama) {
  try {
    const res = await fetch(`/sfx/${nama}.mp3`);
    if (!res.ok) return null;
    return await ctx.decodeAudioData(await res.arrayBuffer());
  } catch {
    return null;
  }
}

export async function bunyi(nama) {
  if (!ctx) return;
  rekaman[nama] ??= ambil(nama);
  const isi = await rekaman[nama];
  if (!isi) return SUARA[nama]?.();
  const s = ctx.createBufferSource();
  s.buffer = isi;
  s.connect(keluaran);
  s.start(ctx.currentTime + (nama === "kena" ? 0.3 : 0));
}
