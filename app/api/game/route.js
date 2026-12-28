import { petaPeran } from "@/lib/kelas/peran-peta";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { punyaAkses } from "@/lib/guru/akses";
import { punyaAksesKelas } from "@/lib/kelas/akses";
import { namaSiswaAbsen } from "@/lib/kelas/absensi";
import { ambilBank, ambilPetaBank } from "@/lib/kuis/bank";
import { acakSoal } from "@/lib/kuis/soal";
import { batasPeriode, peringkatPeriode } from "@/lib/peringkat";

export const dynamic = "force-dynamic";
const DETIK = 20;
const TUNGGU = 30; // detik untuk siswa bergabung sebelum soal pertama
const JEDA = 2; // detik melihat jawaban sebelum soal berikutnya
// Tim ditentukan dari nama, jadi tidak berpindah selama permainan.
const tim = (nama) => [...nama].reduce((a, c) => a + c.charCodeAt(0), 0) % 2;
const json = (data, status = 200) => Response.json(data, { status });
const gagal = (error, status = 400) => json({ error }, status);

async function siapa(kelas, guru) {
  if (guru) return (await punyaAkses()) ? { guru: true } : null;
  if (!(await punyaAksesKelas(kelas))) return null;
  const nama = await namaSiswaAbsen(kelas);
  return nama ? { nama } : null;
}

const sisaWaktu = (r) =>
  Math.max(0, DETIK - (Date.now() - Date.parse(r.mulai_pada)) / 1000);

// kode "" = ruang umum (milik guru). Ruang buatan siswa punya kode 4 huruf.
async function ambilRuang(db, kelas, mode, kode = "") {
  const { data, error } = await db.from("game_ruang").select("*").eq("kelas", kelas).eq("mode", mode).eq("kode", kode).maybeSingle();
  if (error) throw error;
  return data;
}

// Dibaca langsung (tanpa cache) supaya pencabutan token langsung berlaku.
async function adaTokenKelas(db, kelas) {
  const { data, error } = await db.from("token_kelas").select("token").eq("kelas", kelas).maybeSingle();
  if (error) throw error;
  return Boolean(data?.token);
}

async function hapusRuang(db, kelas, mode, kode) {
  let cari = db.from("game_ruang").select("id").eq("kelas", kelas);
  if (mode) cari = cari.eq("mode", mode);
  if (kode !== undefined) cari = cari.eq("kode", kode);
  const { data } = await cari;
  for (const { id } of data ?? []) {
    await db.from("game_jawab").delete().eq("ruang_id", id);
    await db.from("game_ruang").delete().eq("id", id);
  }
}

// Tanpa materi pilihan, diambil acak dari materi kelas yang punya soal.
async function buatRuang(db, kelas, mode, materi, kode = "") {
  if (!materi) {
    const daftar = [...((await ambilPetaBank()) ?? new Map()).keys()].filter((k) => k.startsWith(`${kelas.split("-")[0]}|`));
    materi = daftar[Math.floor(Math.random() * daftar.length)]?.split("|")[1];
  }
  const bank = materi && (await ambilBank(kelas, materi));
  if (!bank) return false;
  const { error } = await db.from("game_ruang").insert({ kelas, mode, kode, soal: acakSoal(bank), mulai_pada: new Date().toISOString() });
  // 23505 = sudah dibuat permintaan lain pada saat yang sama.
  if (error && error.code !== "23505") throw error;
  return true;
}

// Satpam: satu siswa hanya boleh ikut satu game yang masih berjalan.
// Game dianggap selesai bila sudah tamat, atau tidak dibuka siapa pun selama 1 menit.
async function sibukDiRuangLain(db, kelas, idIni, nama) {
  const { data: semua, error } = await db.from("game_ruang").select("*").eq("kelas", kelas);
  if (error) throw error;
  for (const lain of semua ?? []) {
    if (lain.id === idIni || !lain.mulai_pada || lain.nomor >= lain.soal.length || Date.now() - Date.parse(lain.mulai_pada) > 60000) continue;
    const { data } = await db.from("game_jawab").select("nama").eq("ruang_id", lain.id).eq("nama", nama).eq("nomor", -1);
    if (data?.length) return true;
  }
  return false;
}

// Peringkat kelas dari game yang sudah tamat minggu ini.
async function peringkatKelas(db, kelas) {
  const { data, error } = await db.from("game_skor").select("nama,skor,dibuat_pada").eq("kelas", kelas)
    .gte("dibuat_pada", new Date(batasPeriode().minggu).toISOString()).order("dibuat_pada", { ascending: false }).limit(1000);
  return error ? null : peringkatPeriode(data);
}

const PESAN_SIBUK = "Kamu masih ikut game di ruang lain. Selesaikan dulu, ya.";

export async function GET(request) {
  const q = new URL(request.url).searchParams;
  const kelas = q.get("kelas");
  const mode = q.get("mode") === "bos" ? "bos" : "duel";
  try {
    const db = createSupabaseServerClient();
    if (!(await adaTokenKelas(db, kelas))) {
      await hapusRuang(db, kelas);
      return gagal("Token kelas belum dibuat atau sudah dicabut, kuis ditutup.", 403);
    }
  } catch (e) {
    console.error("Game:", e.message);
    return gagal("Game belum bisa dimuat.", 500);
  }
  const aku = await siapa(kelas, q.get("guru") === "1");
  if (!aku) return gagal("Kamu belum masuk atau belum absen.", 403);
  const db = createSupabaseServerClient();
  const isian = (q.get("kode") ?? "").toUpperCase();
  const kode = isian === "GURU" ? "" : isian; // "GURU" = room buatan guru
  try {
    let r = await ambilRuang(db, kelas, mode, kode);
    if (!r && !kode && (await buatRuang(db, kelas, mode))) r = await ambilRuang(db, kelas, mode);
    if (!r) return json({ ruang: null });
    const { data: baris, error } = await db.from("game_jawab").select("nama,nomor,benar,poin").eq("ruang_id", r.id);
    if (error) throw error;

    // Room buatan siswa mode duel = 1 lawan 1. Dua pemain selalu berhadapan.
    const satu = r.mode === "duel" && kode !== "";
    const gabungan = baris.filter((b) => b.nomor === -1).map((b) => b.nama).sort();
    const timDi = satu ? (nama) => (gabungan.indexOf(nama) === 1 ? 1 : 0) : tim;

    // Soal berpindah sendiri. Dipicu oleh layar siapa pun yang sedang terbuka.
    if (r.nomor < r.soal.length) {
      const lewat = (Date.now() - Date.parse(r.mulai_pada)) / 1000;
      let pindah;
      if (r.nomor < 0) {
        pindah = lewat >= TUNGGU && (satu ? gabungan.length >= 2 : baris.length > 0);
      } else {
        // Di duel, soal tutup lebih cepat begitu ada yang merebutnya.
        const rebut = r.mode === "duel" ? baris.filter((b) => b.nomor === r.nomor && b.benar) : [];
        const tutupPada = rebut.length ? DETIK - (Math.max(...rebut.map((b) => b.poin)) - 500) / 1000 : DETIK;
        pindah = lewat >= tutupPada + JEDA;
      }
      if (pindah) {
        const mulai = new Date().toISOString();
        // Syarat nomor lama mencegah soal terlompat bila banyak HP meminta bersamaan.
        const { error: galat } = await db.from("game_ruang").update({ nomor: r.nomor + 1, mulai_pada: mulai }).eq("id", r.id).eq("nomor", r.nomor);
        if (galat) throw galat;
        Object.assign(r, await ambilRuang(db, kelas, mode, kode));
      }
    }

    const selesai = r.nomor >= r.soal.length;
    const berjalan = r.nomor >= 0 && !selesai;
    const sisa = berjalan ? sisaWaktu(r) : 0;
    // Hanya soal yang waktunya sudah habis yang dihitung, supaya kunci tidak bocor.
    // Rebutan: di duel, jawaban benar tercepat (poin terbesar) memenangkan soal.
    const duel = r.mode === "duel";
    const juara = {};
    for (const b of baris) if (b.benar && (!juara[b.nomor] || b.poin > juara[b.nomor].poin)) juara[b.nomor] = b;
    const direbut = duel && Boolean(juara[r.nomor]);
    const ditutup = (n) => n >= 0 && (selesai || n < r.nomor || (n === r.nomor && (!sisa || direbut)));

    const skor = {};
    let benar = 0;
    let salah = 0;
    for (const b of baris) {
      skor[b.nama] ??= 0;
      if (!ditutup(b.nomor)) continue;
      if (!duel || juara[b.nomor] === b) skor[b.nama] += b.poin;
      if (b.benar) benar++;
      else salah++;
    }
    const pemain = Object.keys(skor).length;
    const total = pemain * r.soal.length;
    // Bos Kuis: tidak menjawab sampai soal ditutup dihitung salah.
    // Yang gabung di tengah permainan baru dihitung mulai soal berikutnya.
    if (!duel) {
      const gabung = baris.filter((b) => b.nomor === -1);
      for (let n = 0; n < r.soal.length && ditutup(n); n++) {
        const menjawab = new Set(baris.filter((b) => b.nomor === n).map((b) => b.nama));
        salah += gabung.filter((g) => Math.floor(g.poin / 10) <= n && !menjawab.has(g.nama)).length;
      }
    }
    const hpBos = Math.max(1, Math.ceil(total * 0.6));
    const hpKelas = Math.max(1, Math.ceil(total * 0.4));
    const soal = berjalan ? r.soal[r.nomor] : null;
    const anggota = [0, 0];
    for (const nama of Object.keys(skor)) anggota[timDi(nama)]++;
    const pukulan = 100 / Math.max(1, r.soal.length * 0.7);
    const rugi = [0, 0];
    for (const b of Object.values(juara)) rugi[1 - timDi(b.nama)] += pukulan;
    // Salah jawab: tim lawan langsung menyerang balik.
    for (const b of baris) if (b.nomor >= 0 && !b.benar) rugi[timDi(b.nama)] += pukulan / 2 / Math.max(1, anggota[timDi(b.nama)]);
    const hpTim = rugi.map((x) => Math.max(0, Math.round(100 - x)));
    let combo = [0, 0];
    for (const n of Object.keys(juara).sort((x, y) => x - y)) {
      const t = timDi(juara[n].nama);
      combo = t ? [0, combo[1] + 1] : [combo[0] + 1, 0];
    }

    // Tamat lebih awal (nyawa habis): hentikan soal supaya pemain bebas pindah mode.
    const tamatAwal = duel ? hpTim.includes(0) : hpBos - benar <= 0 || hpKelas - salah <= 0;
    if (tamatAwal && berjalan && !sisaWaktu(r) && r.mulai_pada) {
      await db.from("game_ruang").update({ mulai_pada: null }).eq("id", r.id);
    }

    // Skor dicatat sekali per game (kunci: ruang + nama).
    if ((selesai || (tamatAwal && !sisa)) && pemain) {
      await db.from("game_skor").upsert(Object.entries(skor).map(([nama, s]) => ({ ruang_id: r.id, kelas, nama, skor: s })), { ignoreDuplicates: true });
    }

    return json({
      peringkatKelas: { ...(await peringkatKelas(db, kelas)), peran: await petaPeran(db, kelas) },
      ruang: { id: r.id, mode: r.mode, nomor: r.nomor, jumlah: r.soal.length, selesai },
      mulaiDalam: r.nomor < 0 && baris.length && !(satu && gabungan.length < 2) ? Math.max(0, Math.ceil(TUNGGU - (Date.now() - Date.parse(r.mulai_pada)) / 1000)) : 0,
      sisa: direbut ? 0 : Math.ceil(sisa),
      soal: soal && { pertanyaan: soal.pertanyaan, pilihan: soal.pilihan, jawaban: sisa && !direbut ? null : soal.jawaban },
      pemain,
      setuju: baris.filter((b) => b.nomor === -2).map((b) => b.nama),
      duel: { hp: hpTim, anggota, combo, penyerang: juara[r.nomor]?.nama ?? null },
      // Baris bernomor -1 = daftar gabung. Poin = karakter + 10 x nomor soal pertama yang dihitung.
      daftar: baris.filter((b) => b.nomor === -1).map((b) => ({ nama: b.nama, karakter: b.poin % 10, tim: timDi(b.nama) })).sort((a, b) => a.nama.localeCompare(b.nama)),
      peringkat: Object.entries(skor).sort((a, b) => b[1] - a[1]).slice(0, 5),
      bos: { hp: Math.max(0, hpBos - benar), maks: hpBos, kelas: Math.max(0, hpKelas - salah), maksKelas: hpKelas },
      aku: aku.nama && {
        nama: aku.nama,
        tim: timDi(aku.nama),
        karakter: (baris.find((b) => b.nama === aku.nama && b.nomor === -1)?.poin ?? 0) % 10,
        gabung: aku.nama in skor,
        skor: skor[aku.nama] ?? 0,
        sudah: baris.some((b) => b.nama === aku.nama && b.nomor === r.nomor),
      },
    });
  } catch (e) {
    console.error("Game:", e.message);
    return gagal("Game belum bisa dimuat.", 500);
  }
}

export async function POST(request) {
  const { aksi, kelas, materi, mode: jenis, pilihan, karakter, kode: isian } = (await request.json().catch(() => null)) ?? {};
  const mode = jenis === "bos" ? "bos" : "duel";
  const ketik = String(isian ?? "").toUpperCase();
  const kode = ketik === "GURU" ? "" : ketik;
  const untukGuru = aksi === "buat";
  const aku = await siapa(kelas, untukGuru);
  if (!aku) return gagal("Tidak diizinkan.", 403);
  const db = createSupabaseServerClient();
  try {
    if (!(await adaTokenKelas(db, kelas))) return gagal("Token kelas belum dibuat atau sudah dicabut.", 403);
    if (aksi === "buat") {
      await hapusRuang(db, kelas, mode, "");
      if (!(await buatRuang(db, kelas, mode, materi))) return gagal("Materi ini belum punya soal kuis.");
      return json({ ok: true });
    }
    if (aksi === "room") {
      // Bersihkan room lama (lebih dari 1 jam) sebelum membuat yang baru.
      const { data: lama } = await db.from("game_ruang").select("kode").eq("kelas", kelas).neq("kode", "").lt("mulai_pada", new Date(Date.now() - 3600000).toISOString());
      for (const x of lama ?? []) await hapusRuang(db, kelas, undefined, x.kode);
      const huruf = "ABCDEFGHJKLMNPQRSTUVWXYZ";
      const baru = Array.from({ length: 4 }, () => huruf[Math.floor(Math.random() * huruf.length)]).join("");
      if (!(await buatRuang(db, kelas, mode, undefined, baru))) return gagal("Belum ada soal kuis.");
      return json({ kode: baru });
    }
    const r = await ambilRuang(db, kelas, mode, kode);
    if (!r) return gagal(kode ? "Room tidak ditemukan. Cek kode dan mode game-nya." : "Belum ada ruang game.");
    if (aksi === "cek") return json({ ok: true });
    if (aksi === "ulang") {
      if (await sibukDiRuangLain(db, kelas, r.id, aku.nama)) return gagal(PESAN_SIBUK);
      const { data: awal } = await db.from("game_jawab").select("nama,poin").eq("ruang_id", r.id).eq("nomor", -1);
      if (!awal?.some((p) => p.nama === aku.nama)) return gagal("Kamu tidak ikut permainan ini.");
      await db.from("game_jawab").upsert({ ruang_id: r.id, nama: aku.nama, nomor: -2 }, { ignoreDuplicates: true });
      const { data: suara } = await db.from("game_jawab").select("nama").eq("ruang_id", r.id).eq("nomor", -2);
      if ((suara?.length ?? 0) >= awal.length) {
        const id = crypto.randomUUID();
        // Hanya satu permintaan yang berhasil mengganti ruang.
        const { data: baru, error } = await db.from("game_ruang").update({ id, nomor: -1, soal: acakSoal(r.soal), mulai_pada: new Date().toISOString() }).eq("id", r.id).select("id");
        if (error) throw error;
        if (baru?.length) {
          await db.from("game_jawab").insert(awal.map((p) => ({ ruang_id: id, nama: p.nama, nomor: -1, poin: p.poin % 10 })));
          await db.from("game_jawab").delete().eq("ruang_id", r.id);
        }
      }
    } else if (aksi === "gabung") {
      if (await sibukDiRuangLain(db, kelas, r.id, aku.nama)) return gagal(PESAN_SIBUK);
      const mulaiDari = r.nomor < 0 ? 0 : r.nomor + 1;
      const poin = ([0, 1, 2, 3, 4, 5].includes(karakter) ? karakter : 0) + 10 * mulaiDari;
      const satu = r.mode === "duel" && kode !== "";
      if (satu) {
        const { data: isi } = await db.from("game_jawab").select("nama").eq("ruang_id", r.id).eq("nomor", -1);
        const lawan = (isi ?? []).filter((p) => p.nama !== aku.nama).length;
        if (lawan >= 2) return gagal("Room sudah penuh. Duel hanya untuk 2 siswa.");
        // Lawan sudah datang: mulai 5 detik lagi.
        if (lawan === 1 && r.nomor < 0) await db.from("game_ruang").update({ mulai_pada: new Date(Date.now() - (TUNGGU - 5) * 1000).toISOString() }).eq("id", r.id);
      }
      // Hitungan mundur dimulai saat pemain pertama gabung.
      if (r.nomor < 0) {
        const { data: ada } = await db.from("game_jawab").select("nama").eq("ruang_id", r.id).limit(1);
        if (!ada?.length) await db.from("game_ruang").update({ mulai_pada: new Date().toISOString() }).eq("id", r.id);
      }
      // Gabung ulang diabaikan supaya hitungan awal tidak bisa direset.
      await db.from("game_jawab").upsert({ ruang_id: r.id, nama: aku.nama, nomor: -1, poin }, { ignoreDuplicates: true });
    } else if (aksi === "jawab") {
      const soal = r.soal[r.nomor];
      const sisa = soal ? sisaWaktu(r) : 0;
      if (!sisa) return gagal("Waktu habis.");
      if (r.mode === "duel" && kode !== "") {
        const { data: ikut } = await db.from("game_jawab").select("nama").eq("ruang_id", r.id).eq("nomor", -1).eq("nama", aku.nama);
        if (!ikut?.length) return gagal("Kamu tidak ikut duel ini.");
      }
      if (r.mode === "duel") {
        const { data } = await db.from("game_jawab").select("nama").eq("ruang_id", r.id).eq("nomor", r.nomor).eq("benar", true).limit(1);
        if (data?.length) return gagal("Keduluan! Soal ini sudah direbut.");
      }
      const benar = pilihan === soal.jawaban;
      // Jawaban kedua ditolak oleh primary key, jadi tidak bisa diganti.
      await db.from("game_jawab").insert({ ruang_id: r.id, nama: aku.nama, nomor: r.nomor, benar, poin: benar ? 500 + Math.round(sisa * 1000) : 0 });
      // Kalau semua pemain sudah menjawab, soal langsung ditutup.
      // Di duel, jawaban benar sudah menutup soal sendiri.
      if (!(r.mode === "duel" && benar)) {
        const { data: semua } = await db.from("game_jawab").select("nama,nomor").eq("ruang_id", r.id);
        const pemain = new Set((semua ?? []).map((b) => b.nama));
        const menjawab = (semua ?? []).filter((b) => b.nomor === r.nomor).length;
        if (pemain.size && menjawab >= pemain.size) {
          // Waktu mulai dimundurkan supaya soal ini dianggap sudah habis.
          const habis = new Date(Date.now() - DETIK * 1000).toISOString();
          await db.from("game_ruang").update({ mulai_pada: habis }).eq("id", r.id).eq("nomor", r.nomor);
        }
      }
      return json({ benar });
    }
    return json({ ok: true });
  } catch (e) {
    console.error("Game:", e.message);
    return gagal("Aksi gagal. Coba lagi.", 500);
  }
}
