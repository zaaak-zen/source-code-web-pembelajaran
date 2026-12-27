// Sprite "Martial Hero 1 & 2" karya LuizMelo, lisensi CC0.
// Menambah karakter: taruh PNG (strip mendatar) di public/sprite/<nama>/ lalu daftarkan di sini.
// frame = jumlah gambar per file; kaki = posisi telapak (0-1); hadap = 1 kanan, -1 kiri.
export const PETARUNG = {
  // "Boss: Demon Slime" karya chierit, lisensi CC BY 4.0 (nama pembuat wajib dicantumkan).
  demon: { kaki: 1, hadap: -1, frame: { idle: 6, serang: 9, serang2: 9, kena: 5, kalah: 9, lari: 8 } },
  iblis: { kaki: 0.96, hadap: -1, frame: { idle: 4, serang: 6, serang2: 6, kena: 3, kalah: 6, lari: 4 } },
  ronin: { kaki: 0.61, hadap: 1, frame: { idle: 8, serang: 6, serang2: 6, kena: 4, kalah: 6, lari: 8 } },
  kenji: { kaki: 0.645, hadap: -1, frame: { idle: 4, serang: 4, serang2: 4, kena: 3, kalah: 7, lari: 8 } },
};

// Formasi Bos Kuis, dari depan ke belakang. Ganti "sprite" bila sudah punya karakter baru.
export const TIM_BOS = [
  { sprite: "ronin", warna: "none" },
  { sprite: "kenji", warna: "none" },
  { sprite: "ronin", warna: "hue-rotate(95deg)" },
  { sprite: "kenji", warna: "hue-rotate(200deg)" },
  { sprite: "ronin", warna: "hue-rotate(250deg)" },
];
export const BOS = { sprite: "demon", warna: "none" };
