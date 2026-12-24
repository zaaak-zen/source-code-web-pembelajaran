/*
 * Meme kuis. Ubah teks dan emojinya sesukamu.
 * Mau pakai gambar sendiri? Taruh di public/meme/, lalu isi `gambar`,
 * contoh: gambar: "/meme/benar.jpg"
 * Suara: taruh benar.wav, salah.wav, habis.wav, dan acak.wav di public/meme/.
 */
const meme = {
  pilih: [
    { emoji: "🤨", teks: "Yakin nih, bos?", gambar: "", suara: "/meme/meme1.mp3" },
    { emoji: "👀", teks: "Hmm, menarik pilihannya...", gambar: "", suara: "/meme/meme2.mp3" },
    { emoji: "😎", teks: "Gas, lanjut!", gambar: "", suara: "/meme/meme3.mp3" },
  ],
  habis: [{ emoji: "🐢", teks: "Waktunya keburu kabur!", gambar: "", suara: "/meme/habis1.mp3" }],
  benar: [
    { emoji: "🧠", teks: "Otak encer terdeteksi!", gambar: "", suara: "/meme/benar1.mp3" },
    { emoji: "🔥", teks: "Menyala abangku!", gambar: "", suara: "/meme/benar2.mp3" },
  ],
  salah: [
    { emoji: "😅", teks: "Nyaris! (nyaris jauh)", gambar: "", suara: "/meme/salah1.mp3" },
    { emoji: "🫠", teks: "Tenang, salah itu bagian dari belajar.", gambar: "", suara: "/meme/salah2.mp3" },
  ],
  // Meme di akhir kuis. `benar` = jumlah jawaban benar paling sedikit.
  // Urutkan dari angka terkecil.
  akhir: [
    { benar: 0, emoji: "⭐", teks: "Yuk baca materinya lagi!", gambar: "", suara: "/meme/skor-0.wav" },
    { benar: 1, emoji: "⭐", teks: "Pecah telur!", gambar: "", suara: "/meme/skor1.mp3" },
    { benar: 2, emoji: "⭐", teks: "Dua dapat, lanjut!", gambar: "", suara: "/meme/skor1.mp3" },
    { benar: 3, emoji: "⭐", teks: "Mulai panas nih!", gambar: "", suara: "/meme/skor1.mp3" },
    { benar: 4, emoji: "⭐", teks: "Hampir setengah!", gambar: "", suara: "/meme/skor1.mp3" },
    { benar: 5, emoji: "⭐", teks: "Setengah jalan, bos!", gambar: "", suara: "/meme/skor4.mp3" },
    { benar: 6, emoji: "⭐", teks: "Mulai jago nih!", gambar: "", suara: "/meme/skor4.mp3" },
    { benar: 7, emoji: "⭐", teks: "Wih, lumayan sakti!", gambar: "", suara: "/meme/skor4.mp3" },
    { benar: 8, emoji: "⭐", teks: "Otak encer!", gambar: "", suara: "/meme/skor10.mp3" },
    { benar: 9, emoji: "⭐", teks: "Tipis lagi sempurna!", gambar: "", suara: "/meme/skor10.mp3" },
    { benar: 10, emoji: "⭐", teks: "SEMPURNA! Raja kuis!", gambar: "", suara: "/meme/skor10.mp3" },
  ],
};

export default meme;
