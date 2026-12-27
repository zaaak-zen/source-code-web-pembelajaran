// Sprite "Martial Hero 1 & 2" karya LuizMelo, lisensi CC0.
// Menambah karakter: taruh PNG (strip mendatar) di public/sprite/<nama>/ lalu daftarkan di sini.
// frame = jumlah gambar per file; kaki = posisi telapak (0-1); hadap = 1 kanan, -1 kiri.
export const PETARUNG = {
  // Huntress, King, Wizard, Fantasy Warrior karya LuizMelo.
  huntress: { kaki: 0.61, hadap: 1, frame: { idle: 8, serang: 5, serang2: 5, kena: 3, kalah: 8, lari: 8 } },
  raja: { kaki: 0.61, hadap: 1, frame: { idle: 8, serang: 4, serang2: 4, kena: 4, kalah: 6, lari: 8 } },
  wizard: { kaki: 0.61, hadap: 1, frame: { idle: 6, serang: 8, serang2: 8, kena: 4, kalah: 7, lari: 8 } },
  warrior: { kaki: 0.61, hadap: 1, frame: { idle: 10, serang: 7, serang2: 7, kena: 3, kalah: 7, lari: 8 } },
  // Minotaur & Frost Guardian karya chierit (CC BY 4.0). Penyihir karya LuizMelo (CC0).
  minotaur: { kaki: 1, hadap: -1, isi: 0.352, frame: { idle: 16, serang: 16, serang2: 16, kena: 4, kalah: 6, lari: 12 } },
  frost: { kaki: 1, hadap: -1, isi: 0.5, frame: { idle: 6, serang: 14, serang2: 14, kena: 7, kalah: 16, lari: 10 } },
  "penyihir-api": { kaki: 1, hadap: 1, isi: 0.444, frame: { idle: 8, serang: 8, serang2: 8, kena: 3, kalah: 7, lari: 8 } },
  "penyihir-gelap": { kaki: 1, hadap: 1, isi: 0.414, frame: { idle: 10, serang: 13, serang2: 13, kena: 3, kalah: 18, lari: 8 } },
  // "Boss: Demon Slime" karya chierit, lisensi CC BY 4.0 (nama pembuat wajib dicantumkan).
  demon: { kaki: 1, hadap: -1, frame: { idle: 6, serang: 9, serang2: 9, kena: 5, kalah: 9, lari: 8 } },
  iblis: { kaki: 0.96, hadap: -1, frame: { idle: 4, serang: 6, serang2: 6, kena: 3, kalah: 6, lari: 4 } },
  ronin: { kaki: 0.61, hadap: 1, frame: { idle: 8, serang: 6, serang2: 6, kena: 4, kalah: 6, lari: 8 } },
  kenji: { kaki: 0.645, hadap: -1, frame: { idle: 4, serang: 4, serang2: 4, kena: 3, kalah: 7, lari: 8 } },
};

// Formasi Bos Kuis, dari depan ke belakang. Ganti "sprite" bila sudah punya karakter baru.
export const TIM_BOS = [
  { sprite: "ronin", warna: "none", suara: "hero-samurai" },
  { sprite: "kenji", warna: "none", suara: "hero-geser" },
  { sprite: "huntress", warna: "none", suara: "hero-panah" },
  { sprite: "raja", warna: "none", suara: "hero-berat" },
  { sprite: "wizard", warna: "none", suara: "hero-sihir" },
  { sprite: "warrior", warna: "none", suara: "hero-tembus" },
];
// Bos berganti tiap game baru, di bab mana pun.
// "besar" mengatur ukuran, "efek" mengatur serangan (golok atau sihir).
// "suara" = nama file mp3 di public/sfx/ untuk saat bos muncul dan menyerang.
export const DAFTAR_BOS = [
  { nama: "RAJA IBLIS", nada: 1, sprite: "demon", warna: "none", efek: "golok" },
  { nama: "MINOTAUR", suara: "bos-minotaur", hantam: "hero-berat", nada: 0.75, sprite: "minotaur", warna: "none", efek: "golok", besar: 1.35 },
  { nama: "PENJAGA ES", suara: "bos-penjaga-es", hantam: "bos-sihir-es", nada: 0.55, sprite: "frost", warna: "none", efek: "sihir", warnaEfek: "hue-rotate(-70deg)", besar: 1 },
  { nama: "PENYIHIR API", suara: "bos-penyihir-api", hantam: "bos-sihir-api", nada: 1.3, sprite: "penyihir-api", warna: "none", efek: "sihir", besar: 1.6 },
  { nama: "PENYIHIR GELAP", suara: "bos-penyihir-gelap", hantam: "bos-sihir-api", nada: 1.6, sprite: "penyihir-gelap", warna: "none", efek: "sihir", besar: 1 },
];
