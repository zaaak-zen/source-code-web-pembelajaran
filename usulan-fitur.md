# Usulan Fitur — Warung Kode

Dokumen kerja untuk lima usulan fitur yang belum dikerjakan. Isinya bukan
status implementasi (itu ada di `status.md`) dan bukan aturan struktur (itu ada
di `readme.md`), melainkan rancangan: tujuan, keputusan yang perlu diambil,
perubahan skema, file yang tersentuh, batasan, dan cara mengujinya.

Terakhir diperbarui: 14 Desember 2026
Status: **usulan, belum dikerjakan**.

| No | Fitur | Manfaat utama | Perubahan skema | Perkiraan |
|---|---|---|---|---|
| 1 | Rekap kehadiran per siswa | Guru bisa melihat persentase hadir, bukan hanya absensi per tanggal | Tidak ada | 1–2 hari |
| 2 | Kuis berjadwal + batas waktu | Kuis hanya bisa dikerjakan di jendela waktu tertentu | `materi` + `kuis_sesi` (tahap 2) | 2 hari (lunak) / +2 hari (keras) |
| 3 | Pengumuman kelas | Guru bisa memberi informasi ke satu kelas tanpa akun siswa | Tabel `pengumuman` | 1 hari |
| 4 | Identitas siswa saat kuis (PIN) | Nilai tidak lagi bergantung pada ejaan nama dan tidak mudah dikerjakan atas nama teman | `kuis_hasil.siswa_id` | 2–3 hari |
| 5 | Tanya AI & soal kuis dari isi PDF | Materi yang isinya hanya lampiran PDF tetap bisa ditanyakan dan dibuatkan soal | Tabel `materi_teks` | 4–6 hari |

Catatan umum: semua perubahan skema ditulis dengan `if not exists` agar
`supabase/schema.sql` tetap aman dijalankan ulang. Setiap file atau dependensi
baru tetap memerlukan persetujuan pemilik proyek sesuai `readme.md`.

---

## 1. Rekap kehadiran per siswa

### 1.1 Tujuan

`/guru/absen` hanya menampilkan satu tanggal. Guru tidak punya cara melihat
"Budi sudah berapa kali hadir bulan ini". Data mentahnya sudah lengkap di tabel
`absensi`, jadi fitur ini hanya menambah tampilan dan ekspor.

### 1.2 Keputusan yang perlu diambil

| Hal | Usulan |
|---|---|
| Persentase kehadiran | `hadir / (hadir + izin + sakit + alfa)`. Hari yang belum dicatat **tidak** dihitung alfa, tetapi ditampilkan di kolom terpisah ("Belum dicatat"). |
| Rentang | Satu bulan kalender, bawaan bulan berjalan. Boleh pilih bulan lain. Tidak ada rentang bebas agar kueri tetap ringan. |
| Cakupan siswa | Semua siswa di kelas yang dipilih, termasuk yang belum punya catatan sama sekali. |
| Kelas "Semua kelas" | Boleh, tetapi tabel dikelompokkan per kelas. |
| Ekspor | CSV per kelas per bulan, bukan Excel, agar tidak menambah dependensi. |

### 1.3 Data

Tidak ada tabel baru. Kueri yang dibutuhkan:

```js
// Absensi satu bulan untuk satu kelas
supabase
  .from("absensi")
  .select("siswa_id, tanggal, status, siswa!inner(id, nama, kelas)")
  .eq("siswa.kelas", kelas)
  .gte("tanggal", awalBulan)
  .lte("tanggal", akhirBulan);
```

Cara yang lebih sederhana dan aman dipakai sekarang: baca `siswa` per kelas,
lalu baca `absensi` untuk rentang tanggal, lalu gabungkan di JavaScript dengan
`Map`, seperti `/guru/absen` menggabungkan status. Jumlah baris satu bulan
masih kecil (siswa × 30), jadi tidak perlu view SQL.

Indeks yang sudah ada sudah cukup: `absensi_siswa_tanggal_uniq` dan
`absensi_tanggal_idx`.

### 1.4 Halaman dan alur

Rute baru: `/guru/absen/rekap` (atau `/guru/rekap-absen`, pilih satu).

1. Filter: kelas (wajib dipilih, bukan "semua" agar CSV jelas) dan bulan.
2. Ringkasan: total siswa, rata-rata kehadiran kelas, jumlah hari tercatat.
3. Tabel: `Nama | Hadir | Izin | Sakit | Alfa | Belum dicatat | %`.
4. Detail per siswa (opsional): klik nama membuka daftar tanggal + status.
5. Tombol **Unduh CSV** ke `/guru/absen/rekap/csv?kelas=...&bulan=...`.

Format CSV: UTF-8 dengan BOM (agar Excel membaca huruf beraksen dengan benar),
pemisah koma, nama berkas `rekap-kehadiran-<kelas>-<YYYY-MM>.csv`. Isi kolom
sama dengan tabel. Nama siswa yang mengandung koma diberi tanda kutip.

### 1.5 File yang tersentuh

- `app/guru/absen/rekap/page.jsx` — halaman rekap (Server Component).
- `app/guru/absen/rekap/csv/route.js` — route handler CSV, memeriksa
  `punyaAkses()` sendiri.
- `app/guru/absen/page.jsx` — tautan "Rekap kehadiran" di kepala halaman.
- `app/guru/page.jsx` — deskripsi menu Absensi ditambah tautan rekap.
- `lib/guru/absen.js` — fungsi murni penyusun rekap dan CSV (bisa diuji tanpa
  database).
- `app/globals.css` — kelas tabel rekap bila belum ada (kemungkinan besar
  memakai `dashboardTable` yang sudah ada).

Tidak ada dependensi baru.

### 1.6 Batasan

- Persentase hanya bermakna bila guru rajin mencatat. Hari yang tidak dicatat
  sengaja tidak dianggap alfa; kolom "Belum dicatat" memperlihatkan selisihnya.
- Rekap tidak menghitung "hari efektif sekolah"; kalender libur tidak diketahui
  aplikasi.
- Siswa yang dihapus hilang dari rekap karena `on delete cascade`.
- Batas baris: satu bulan × jumlah siswa. Jika suatu saat ribuan baris,
  pindahkan agregasi ke SQL.

### 1.7 Uji

1. Buat 2 siswa, catat hadir/izin/sakit/alfa pada 3 tanggal berbeda.
2. Buka rekap: angka per status dan persentase harus cocok dengan hitungan
   manual.
3. Pilih bulan tanpa data: tampil kosong dengan pesan, bukan error.
4. Unduh CSV dan buka di Excel: kolom rapi, huruf benar, tidak ada baris
   tergeser.
5. Akses `/guru/absen/rekap` tanpa login: dialihkan ke `/guru/login`.

---

## 2. Kuis berjadwal + batas waktu

### 2.1 Tujuan

Guru dapat menentukan kapan kuis dibuka dan ditutup, serta berapa lama siswa
boleh mengerjakan. Sebelum jendela dibuka atau setelah ditutup, tombol kuis
tidak bisa dipakai dan `/api/kuis` menolak permintaan.

### 2.2 Keputusan yang perlu diambil

| Hal | Usulan |
|---|---|
| Menempel di mana | Di `materi` (satu materi punya satu kuis), bukan di `kuis_bank`. Jadwal tetap ada walau bank soal disusun ulang. |
| Kosong berarti | `kuis_mulai`/`kuis_selesai` null = kuis selalu terbuka seperti sekarang. |
| Zona waktu | Form memakai `datetime-local`; server menafsirkannya sebagai `Asia/Jakarta` (`+07:00`), bukan zona waktu server. |
| Timer tahap 1 | **Lunak**: hitung mundur di browser, kirim otomatis saat habis. Server menolak jawaban setelah durasi + toleransi 30 detik. |
| Timer tahap 2 | **Keras**: catat sesi mulai di server (`kuis_sesi`) sehingga memuat ulang halaman tidak mereset waktu. Dikerjakan setelah tahap 1 stabil. |

Alasan dua tahap: tanpa akun, timer murni di browser selalu bisa diakali dengan
memuat ulang halaman. Penegakan keras membutuhkan identitas siswa yang stabil
(lihat fitur 4), jadi kedua fitur ini saling melengkapi.

### 2.3 Skema (tahap 1)

```sql
alter table public.materi
  add column if not exists kuis_mulai timestamptz;
alter table public.materi
  add column if not exists kuis_selesai timestamptz;
alter table public.materi
  add column if not exists kuis_durasi_menit integer;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'materi_kuis_durasi_check'
  ) then
    alter table public.materi
      add constraint materi_kuis_durasi_check
      check (kuis_durasi_menit is null
             or kuis_durasi_menit between 1 and 180);
  end if;
end $$;
```

### 2.4 Skema (tahap 2, timer keras)

```sql
create table if not exists public.kuis_sesi (
  id uuid primary key default gen_random_uuid(),
  kelas text not null,
  materi text not null,
  siswa_id uuid references public.siswa (id) on delete cascade,
  nama text,
  mulai timestamptz not null default now(),
  selesai timestamptz,
  dibuat_pada timestamptz not null default now()
);

create unique index if not exists kuis_sesi_aktif_uniq
  on public.kuis_sesi (kelas, materi, siswa_id)
  where selesai is null;

alter table public.kuis_sesi enable row level security;
```

### 2.5 Penegakan server

**`/api/kuis`**

1. Baca materi, lalu periksa jendela waktu:
   - `sekarang < kuis_mulai` → 403 "Kuis belum dibuka."
   - `sekarang > kuis_selesai` → 403 "Kuis sudah ditutup."
2. Periksa `kuis_jumlah > 0` dan bank soal ada.
3. Di token, simpan `mulai = Date.now()` dan
   `kedaluwarsa = min(sekarang + durasi, kuis_selesai)`.
4. Tahap 2: sebelum token dibuat, cek/buat baris `kuis_sesi` untuk siswa itu.
   Bila sesi sudah ada dan sudah lewat durasi, tolak.

**Penting soal cache:** `ambilMateri` memakai cache 60 detik
(`lib/materi/kelas.js`). Aksi guru sudah memanggil `lupakanMateri()`, sehingga
jadwal yang baru disimpan langsung terlihat. Namun pergantian jendela secara
otomatis (mis. kuis dibuka pukul 07:00) bisa terlambat sampai 60 detik. Untuk
batas waktu yang presisi, buat pembaca jadwal tanpa cache:

```js
// lib/materi/jadwal.js
export async function ambilJadwalKuis(kelas, materi) {
  // select kuis_mulai, kuis_selesai, kuis_durasi_menit dari materi
  // tanpa dariCache()
}
```

**`/api/kuis/nilai`**

- Token sudah memuat `kedaluwarsa`; tolak bila lewat.
- Tahap 1: bandingkan `sekarang - token.mulai` dengan durasi + 30 detik.
- Tahap 2: periksa `kuis_sesi.selesai` dan tandai selesai setelah dinilai.

**Halaman kuis dan halaman materi**

`app/smk/[kelas]/[materi]/page.jsx` saat ini menampilkan tombol "Kerjakan kuis"
bila `kuis_jumlah > 0`. Tambahkan tiga keadaan: `Belum dibuka` (dengan waktu
buka), `Dibuka sampai ...`, `Ditutup`. Halaman kuis juga menampilkan countdown
dan tombol kirim otomatis.

### 2.6 Tampilan timer

- Hitung mundur di kanan atas kartu soal, `aria-live="off"` selama berjalan dan
  diofkan menjadi `polite` pada 60 detik terakhir agar tidak mengganggu
  pembaca layar.
- Peringatan visual pada 5 menit dan 1 menit tersisa (warna aksen, bukan
  animasi berkedip).
- Saat habis: jawaban yang sudah dipilih dikirim otomatis; bila pengiriman
  gagal, tampilkan pesan dan tombol "Kirim sekarang" (jangan membuang jawaban).
- Jangan memakai `beforeunload` yang memblokir; cukup peringatan di dalam
  halaman.

### 2.7 File yang tersentuh

- `supabase/schema.sql` — kolom jadwal + (tahap 2) tabel `kuis_sesi`.
- `lib/materi/kelas.js` — kolom baru dibaca/ditulis, `barisKeMateri`.
- `lib/materi/aksi.js` + `components/Guru/FormMateri.jsx` — input jadwal dan
  durasi.
- `lib/materi/jadwal.js` — pembaca jadwal tanpa cache (baru).
- `app/api/kuis/route.js`, `app/api/kuis/nilai/route.js`,
  `lib/kuis/token.js` — penegakan waktu.
- `components/Kuis/Kuis.jsx` + CSS — countdown dan pengiriman otomatis.
- `app/smk/[kelas]/[materi]/page.jsx`, `app/smk/[kelas]/[materi]/kuis/page.jsx`
  — status buka/tutup.

Tidak ada dependensi baru.

### 2.8 Batasan

- Timer lunak bisa diakali dengan memuat ulang halaman; ini disengaja pada
  tahap 1 dan ditutup pada tahap 2.
- Siswa yang memakai perangkat berbeda tetap bisa mengerjakan dua kali bila
  identitas belum diperkuat (fitur 4).
- Guru yang mengubah jadwal saat siswa sedang mengerjakan tidak membatalkan
  token yang sudah terbit; token tetap berlaku sampai `kedaluwarsa`.
- Kuis tanpa `kuis_selesai` yang melewati tengah malam tetap terbuka; guru
  perlu menutupnya manual.

### 2.9 Uji

1. Set jadwal mulai 5 menit ke depan, simpan, buka halaman siswa: tombol
   tertutup dan ada waktu buka.
2. Tunggu lewat waktu buka (atau set waktu lampau): kuis terbuka, token terbit.
3. Set durasi 1 menit, kerjakan, tunggu habis: jawaban terkirim otomatis dan
   skor tampil.
4. Panggil `/api/kuis` langsung setelah jendela ditutup: 403.
5. Ubah jadwal lalu simpan: siswa melihat perubahan paling lama 60 detik
   (kecuali memakai pembaca tanpa cache).

---

## 3. Pengumuman kelas

### 3.1 Tujuan

Memberi guru kanal informasi per kelas ("bawa buku bab 3 besok", "kuis
dibuka Jumat") tanpa akun siswa dan tanpa aplikasi pesan pihak ketiga.
Pengumuman tampil di halaman kelas yang sudah dijaga token.

### 3.2 Keputusan yang perlu diambil

| Hal | Usulan |
|---|---|
| Bentuk isi | Teks biasa dengan baris baru, maksimal 1.000 karakter. Tanpa Markdown/HTML agar tidak ada risiko injeksi. |
| Judul | Opsional, maksimal 100 karakter. |
| Tampil sampai | Opsional. Lewat tanggal, pengumuman tidak ditampilkan lagi (tidak dihapus). |
| Penting | Satu flag `penting` untuk menaruh di atas. Tanpa fitur "baca" per siswa karena tidak ada akun. |
| Jumlah tampil | Tiga terbaru di halaman kelas; sisanya di halaman arsip per kelas. |
| Siapa yang menulis | Hanya guru (halaman `/guru/pengumuman`). |

### 3.3 Skema

```sql
create table if not exists public.pengumuman (
  id uuid primary key default gen_random_uuid(),
  kelas text not null,
  judul text not null default '',
  isi text not null check (length(btrim(isi)) between 1 and 1000),
  penting boolean not null default false,
  tampil_sampai date,
  dibuat_pada timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now()
);

create index if not exists pengumuman_kelas_idx
  on public.pengumuman (kelas, dibuat_pada desc);

alter table public.pengumuman enable row level security;
```

RLS aktif tanpa kebijakan, sama seperti tabel lain; akses hanya lewat service
role dari server.

### 3.4 Halaman dan alur

- `/guru/pengumuman` — pilih kelas, daftar pengumuman, form tambah, tombol
  ubah/hapus. Semua aksi lewat server action di `lib/guru/pengumuman.js` dan
  memeriksa `punyaAkses()`.
- `/smk/[kelas]` — setelah header kelas, tiga pengumuman terbaru yang masih
  berlaku, dengan tanggal dan penanda **Penting**. Tautan "Lihat semua" ke
  `/smk/[kelas]/pengumuman` (halaman arsip, tetap di dalam token kelas).
- `/guru/page.jsx` — menu baru "Pengumuman".

Server action memvalidasi `kelas` terhadap `config/education.js` (`daftarKelas`)
agar tidak ada kelas karangan yang masuk database.

### 3.5 File yang tersentuh

- `supabase/schema.sql` — tabel `pengumuman`.
- `lib/guru/pengumuman.js` — baca/tulis + server actions (baru).
- `app/guru/pengumuman/page.jsx` — halaman guru (baru).
- `app/smk/[kelas]/page.jsx` — blok pengumuman.
- `app/smk/[kelas]/pengumuman/page.jsx` — arsip (baru, opsional).
- `app/guru/page.jsx` — menu.
- `app/globals.css` — gaya blok pengumuman (memakai token editorial).

Tidak ada dependensi baru.

### 3.6 Batasan

- Tidak ada notifikasi; siswa hanya melihat saat membuka halaman kelas.
- Pengumuman tidak bisa ditargetkan ke siswa tertentu.
- Pengumuman ikut tidak terlihat bila token kelas belum dimasukkan; ini
  konsisten dengan pembatasan halaman lain.
- Tidak ada riwayat "sudah dibaca".

### 3.7 Uji

1. Buat pengumuman untuk kelas 10 tanpa tanggal berakhir.
2. Buka `/smk/10`: pengumuman muncul di atas daftar materi.
3. Buat pengumuman dengan `tampil_sampai` kemarin: tidak muncul, tetapi masih
   ada di `/guru/pengumuman`.
4. Isi 1.001 karakter: ditolak dengan pesan.
5. Hapus pengumuman: hilang dari halaman siswa.
6. Akses halaman guru tanpa login: dialihkan.

---

## 4. Identitas siswa saat kuis (PIN)

### 4.1 Masalah yang diselesaikan

Saat ini nama siswa dipilih dari daftar kelas, lalu dikirim ke
`/api/kuis/nilai`. Server menyimpan `nama` tanpa tahu siswa mana pemiliknya.
Akibatnya:

- Siswa bisa mengerjakan kuis atas nama teman.
- Riwayat nilai dicocokkan lewat nama persis; salah eja atau nama diubah di
  absensi memutus pencocokan.
- Papan skor menggabungkan nama yang sama dan memisahkan ejaan yang berbeda.

### 4.2 Usulan

Gunakan **kode riwayat** yang sudah ada (`kode_riwayat`, 6 karakter, per siswa,
bisa dicabut guru) sebagai PIN saat memulai kuis. Tidak ada tabel atau jenis
kode baru. Setelah PIN terverifikasi, simpan `siswa_id` pada hasil kuis.

| Hal | Keputusan |
|---|---|
| PIN | Kode 6 karakter yang sama dengan kode riwayat. Guru tidak perlu membagikan dua kode. |
| Kapan diminta | Setelah siswa memilih namanya, sebelum soal diminta. |
| Verifikasi | Di `/api/kuis` (server), bukan di browser. Dengan begitu menebak PIN juga dibatasi sebelum soal keluar. |
| Hasil | `kuis_hasil.siswa_id` diisi; `nama` diambil ulang dari tabel `siswa` di server (bukan dari client). |
| Siswa tanpa kode | Transisi: boleh mengerjakan tanpa PIN, tetapi ditandai "tanpa PIN" dan tidak masuk papan skor berbasis siswa. Tahap akhir (opsional): wajib punya kode. |
| Cookie | Bila perangkat sudah punya akses riwayat (`riwayat_kelas`), PIN tidak perlu diminta lagi untuk kelas itu. |
| Pembatas | 10 percobaan gagal per IP per 10 menit, terpisah dari pembatas halaman riwayat. |

### 4.3 Skema

```sql
alter table public.kuis_hasil
  add column if not exists siswa_id uuid
  references public.siswa (id) on delete set null;

create index if not exists kuis_hasil_siswa_idx
  on public.kuis_hasil (kelas, materi, siswa_id);

create index if not exists kuis_hasil_siswa_riwayat_idx
  on public.kuis_hasil (siswa_id, kelas, dibuat_pada desc);
```

`on delete set null`, bukan `cascade`: menghapus siswa tidak boleh menghapus
nilai yang sudah tercatat. Baris lama tetap `null` dan jatuh ke pencocokan nama.

### 4.4 Perubahan alur

**Di browser (`components/Kuis/Kuis.jsx`)**

1. Siswa memilih nama dari daftar (`PilihSiswa`).
2. Bila siswa itu punya kode (bisa dikirim sebagai penanda dari server, tanpa
   mengirim kodenya), tampilkan kolom **PIN**.
3. `POST /api/kuis` dengan `{ kelas, materi, siswaId, kode }`.
4. Bila PIN salah: pesan umum "PIN tidak cocok", 400/403; hitung percobaan
   gagal.
5. Bila siswa tidak punya kode: tombol "Saya belum punya PIN" mengizinkan
   lanjut tanpa `siswaId` (dicatat tanpa siswa_id).

**Di `/api/kuis`**

```js
// ringkas
if (siswaId) {
  const cocok = await cariSiswaDenganKode(kelas, kode); // lib/kelas/riwayat.js
  if (!cocok || cocok.siswa_id !== siswaId) return 403;
  const siswa = await ambilSiswa(siswaId);            // nama kanonis
  namaTerverifikasi = siswa.nama;
}
```

`cariSiswaDenganKode` sudah ada dan mengembalikan `siswa_id`. Tambahkan
pemeriksaan bahwa siswa itu memang berada di kelas tersebut.

**Di token**

Sertakan `siswaId` dan `nama` yang sudah diverifikasi ke dalam token
terenkripsi, sehingga `/api/kuis/nilai` tidak perlu mempercayai body lagi.

**Di `/api/kuis/nilai`**

- Baca `siswaId`/`nama` dari token, bukan dari body.
- Simpan `siswa_id` bila ada.
- Papan skor: kelompokkan per `siswa_id` bila ada, selain itu per
  `lower(nama)` seperti sekarang. Ini otomatis memperbaiki urusan beda huruf
  besar/kecil.

**Riwayat nilai (`lib/kelas/riwayat.js`, `app/smk/[kelas]/riwayat/page.jsx`)**

- Cari nilai dengan `siswa_id = ...`.
- Bila belum ada baris ber-`siswa_id` (data lama), jatuhkan ke pencocokan nama
  seperti sekarang.

**Panel guru (`/guru/riwayat`)**

- Tombol **Buat kode untuk semua siswa di kelas ini** agar guru tidak membuat
  kode satu per satu.
- Tabel kode bisa disalin/diunduh sebagai CSV nama + kode untuk dibagikan.

### 4.5 File yang tersentuh

- `supabase/schema.sql` — kolom + indeks `kuis_hasil.siswa_id`.
- `app/api/kuis/route.js` — verifikasi PIN, token berisi siswa.
- `app/api/kuis/nilai/route.js` — simpan `siswa_id`, papan skor per siswa.
- `lib/kuis/token.js` — tidak berubah bentuk, hanya isi token.
- `lib/kelas/riwayat.js` — helper verifikasi dipakai bersama; pembatas gagal
  dengan kunci terpisah.
- `components/Kuis/Kuis.jsx` — langkah PIN.
- `app/smk/[kelas]/[materi]/kuis/page.jsx` — kirim daftar siswa + penanda
  punya kode.
- `app/guru/riwayat/page.jsx` + `lib/guru/riwayat.js` (bila belum ada) —
  pembuatan massal.
- `app/smk/[kelas]/riwayat/page.jsx` — baca lewat `siswa_id`.

Tidak ada dependensi baru.

### 4.6 Batasan

- PIN bisa dibagikan ke teman; gunakan tombol Ganti kode bila curiga. Ini
  pengamanan identitas ringan, bukan autentikasi penuh.
- Bila guru menghapus siswa, `siswa_id` pada nilai menjadi `null` (nilai tetap
  ada) dan riwayat kembali mencocokkan lewat nama.
- Siswa yang belum punya kode tetap bisa mengerjakan (transisi). Bila ingin
  semua wajib, guru harus membuat kode untuk seluruh kelas lebih dulu.
- PIN yang sama dipakai untuk riwayat dan kuis; mengganti kode akan memutus
  cookie riwayat siswa (memang disengaja).

### 4.7 Uji

1. Buat kode untuk satu siswa, kerjakan kuis dengan PIN benar: nilai tersimpan
   dengan `siswa_id`, riwayat langsung cocok.
2. PIN salah: soal tidak keluar, pesan umum, percobaan tercatat.
3. Kerjakan atas nama siswa lain dengan PIN sendiri: ditolak.
4. Ganti kode, ulangi kuis: PIN lama ditolak, PIN baru diterima.
5. Hapus siswa: nilai lama tetap tampil di rekap, `siswa_id` menjadi null.
6. Login guru, buat kode massal satu kelas: semua siswa mendapat kode unik.

---

## 5. Tanya AI dan pembuatan soal dari isi PDF — bisa?

**Jawaban singkat: bisa, tetapi bukan dengan mengirim berkas PDF ke AI saat
siswa bertanya atau saat guru menekan tombol buat soal.** Isi PDF harus
diekstrak menjadi teks lebih dulu, disimpan di database, lalu potongan yang
relevan dikirim ke AI. Tanpa langkah itu, AI (yang dipakai sekarang lewat
Chat Completions) tidak pernah membaca isi lampiran.

### 5.1 Kondisi sekarang

- `lib/kuis/soal.js` → `ringkasMateri()` hanya membaca blok `konten`.
- `app/api/tanya/route.js` → `ringkasMateri()` juga hanya blok `konten`.
- `materi.berkas` hanya metadata; isi berkas tidak pernah dibaca.
- `status.md` mencatat: "PDF buku tidak bisa dijadikan bahan soal secara
  langsung."

Akibatnya, empat bab kelas 10 yang isi utamanya ada di PDF tidak punya bahan
untuk tanya AI maupun soal AI.

### 5.2 Kendala mutu ekstraksi

Ekstraksi teks PDF buku ini sudah dicoba dan bermasalah: teks yang dijustify
terpecah menjadi `pent ing`, `teknolo gi`, `dasar-das ar`. Penyebabnya spasi
sisipan di dalam baris, bukan baris baru, sehingga aturan penyambungan baris
biasa tidak menolong. Teks yang rusak seperti ini **tidak boleh** langsung
dikirim ke AI: soal dan jawaban akan ikut rusak atau mengarang.

Karena itu fitur ini punya gerbang mutu sebelum dinyalakan (lihat 5.6).

### 5.3 Dua jalur ekstraksi

| Jalur | Cara kerja | Kelebihan | Kekurangan |
|---|---|---|---|
| **A. Skrip offline** (disarankan lebih dulu) | Perluas `scripts/siapkan-bab.py` (PyMuPDF/pdfplumber) untuk menghasilkan teks per halaman, lalu simpan ke database lewat skrip Node | Mutu terbaik; bisa dibandingkan beberapa mesin; tidak menambah dependensi runtime; cocok untuk 4 buku yang sudah ada | PDF baru yang diunggah guru lewat form belum otomatis punya teks; perlu jalankan skrip |
| **B. Ekstrak saat unggah** | Di `POST /guru/materi/berkas`, ekstrak PDF dengan pustaka Node (mis. `unpdf`/`pdfjs-dist`), simpan hasilnya | PDF baru langsung siap dipakai AI | Menambah dependensi (perlu persetujuan); unggah jadi lebih lambat; mutu bisa lebih rendah daripada PyMuPDF |

Usulan: **jalur A dulu** untuk empat bab, lalu jalur B sebagai pelengkap bila
alurnya sudah terbukti. Keduanya menulis ke tabel yang sama.

### 5.4 Penyimpanan teks

Jangan simpan satu kolom teks raksasa di `materi`; simpan potongan agar bisa
dipilih sebagian per pertanyaan.

```sql
create table if not exists public.materi_teks (
  id bigint generated always as identity primary key,
  materi_id uuid not null references public.materi (id) on delete cascade,
  urutan integer not null,
  halaman integer,
  judul text not null default '',
  isi text not null check (length(btrim(isi)) > 0),
  dibuat_pada timestamptz not null default now()
);

create unique index if not exists materi_teks_urut_uniq
  on public.materi_teks (materi_id, urutan);

create index if not exists materi_teks_materi_idx
  on public.materi_teks (materi_id, halaman);

alter table public.materi_teks enable row level security;
```

- Satu baris = satu potongan sekitar **1.000–1.500 karakter**, tumpang tindih
  100–150 karakter agar kalimat di batas potongan tidak hilang.
- `halaman` dipakai untuk menyebut sumber ("Kutipan buku halaman 42") dan
  memudahkan guru memeriksa.
- `lib/materi/kelas.js` perlu menyertakan `id` materi di `barisKeMateri`
  (sekarang tidak diambil) agar penulisan potongan punya kunci asing.

Perkiraan ukuran: empat bab (26+84+76+53 halaman) kira-kira 250–500 ribu
karakter. Ini kecil untuk Postgres dan tidak perlu tabel terpisah di Storage.

### 5.5 Pemilihan potongan (retrieval)

Tidak perlu vector database. Skala satu sekolah cukup memakai pencocokan kata
kunci yang sudah ada di `app/api/tanya/route.js` (`kataKunci`, `pisahKata`,
`KATA_UMUM`).

Rencana:

1. Pindahkan fungsi kata kunci + penilaian kecocokan ke
   `lib/materi/relevansi.js` (fungsi murni).
2. `lib/materi/teks.js` membaca seluruh potongan satu materi (di-cache React
   per permintaan).
3. Pilih **4–6 potongan** teratas berdasarkan jumlah kata pertanyaan yang
   muncul, urutkan kembali sesuai urutan asli, lalu batasi totalnya sekitar
   **3.500–4.000 karakter** (anggaran yang sekarang dipakai
   `MAKS_KARAKTER_MATERI`).
4. Judul, deskripsi, dan blok `tujuan` tetap selalu dikirim sebagai kerangka.

Bila pertanyaan tidak memuat kata kunci yang cocok, kirim potongan awal buku
sebagai konteks umum (seperti perilaku `ringkasMateri` sekarang).

### 5.6 Perubahan prompt

**Tanya AI** — konteks menjadi dua bagian:

```text
Materi (blok konten):
...

Kutipan buku (PDF):
[halaman 41] ...
[halaman 42] ...
```

Aturan tambahan untuk model:

- Jawab hanya dari materi + kutipan di atas.
- Bila kutipan menyebut halaman, sebutkan halamannya di jawaban agar siswa bisa
  memeriksa.
- Bila kutipan tampak terpotong atau tidak lengkap, katakan bagian itu tidak
  terbaca dengan jelas; jangan menebak.

**Pembuatan soal (`lib/kuis/ai.js`)** — `ringkasMateri(materi)` diganti
`ringkasSumber(materi, potongan)` yang menggabungkan blok konten dan kutipan.
Aturan prompt ditambah:

- Setiap soal harus dapat dijawab dari kutipan yang diberikan.
- Jangan membuat soal tentang bagian yang tidak ada di kutipan.
- Pembahasan boleh menyebut halaman sumber.

Validasi bentuk soal (`validasiSoalAi`) tidak berubah.

### 5.7 Gerbang mutu sebelum dinyalakan

Ekstraksi harus lolos pemeriksaan ini lebih dulu:

1. Ambil 10 halaman acak per buku (bukan hanya awal bab).
2. Hitung kata yang tampak rusak (mis. `pent ing`, `teknolo gi`) secara manual
   atau dengan aturan sederhana: token 1–2 huruf yang diapit kata lain dalam
   jumlah besar.
3. Target: **kurang dari 2% kata rusak** pada sampel.
4. Bila gagal: ganti mesin/parameter ekstraksi (PyMuPDF dengan mode blok,
   pdfplumber dengan `layout=True`), lalu ulangi. Jangan memakai pembersih
   "tebak-tebakan" yang bisa mengubah istilah teknis.

Hasil ekstraksi juga perlu bisa dilihat guru: di `/guru/materi/[kelas]/[materi]`
tampilkan ringkas "Teks PDF: N potongan, X karakter" dan tombol pratinjau
beberapa potongan. Bila kosong, tombol tanya AI dan buat soal tidak memakai
PDF untuk materi itu (tetap jalan dengan `konten`).

### 5.8 Rencana bertahap

| Tahap | Isi | Hasil yang terlihat |
|---|---|---|
| 1 | Ekstrak 4 buku lewat skrip, simpan ke `materi_teks`, tampilkan pratinjau di panel guru | Guru bisa memeriksa mutu teks |
| 2 | Tanya AI memakai potongan PDF | Siswa bisa bertanya tentang isi bab yang hanya ada di PDF |
| 3 | Pembuatan soal AI memakai potongan PDF | Guru bisa menyusun bank soal dari isi buku |
| 4 | (Opsional) Ekstrak otomatis saat unggah PDF baru | PDF baru langsung siap dipakai AI |

Setiap tahap berdiri sendiri; bila tahap 1 menunjukkan mutu buruk, tahap
berikutnya ditunda tanpa merusak fitur yang sudah ada.

### 5.9 Batasan dan risiko

- **AI tetap tidak membaca PDF asli.** Yang dikirim hanya teks hasil ekstraksi.
  Gambar, tabel, dan diagram tidak ikut.
- **Potongan terpilih mungkin tidak memuat jawaban.** Karena retrieval berbasis
  kata kunci, istilah yang berbeda (sinonim) bisa meleset. Mitigasi: kirim
  beberapa potongan dan minta model menyebut bila tidak tercakup.
- **Kualitas soal bergantung mutu teks.** Karena itu gerbang mutu wajib.
- **Biaya per permintaan** naik karena konteks PDF, tetapi tetap dibatasi
  anggaran karakter yang sama seperti sekarang.
- **Hak cipta buku:** teks buku hanya disimpan untuk keperluan pembelajaran
  internal sekolah; jangan menampilkan potongan panjang mentah di halaman
  siswa.
- **Ukuran respons AI:** pembuatan soal sudah dibatasi 8.000 token keluaran
  dan timeout 120 detik; potongan yang terlalu banyak bisa membuat model
  kehabisan ruang. Batasi potongan, bukan menaikkan batas tanpa henti.

### 5.10 Uji penerimaan

1. Tanyakan hal yang **hanya** ada di PDF (misalnya istilah dari halaman
   tertentu) di halaman materi: jawaban benar dan menyebut halaman.
2. Tanyakan hal di luar buku: AI mengatakan tidak tercakup, tidak mengarang.
3. Buat 5 soal dari materi yang hanya punya PDF: semua soal dapat dijawab dari
   buku; periksa manual satu per satu.
4. Hapus lampiran/materi: baris `materi_teks` ikut terhapus (`on delete
   cascade`), tanya AI kembali memakai `konten` saja.
5. Matikan akses AI (kosongkan `AI_API_KEY` sementara): halaman menampilkan
   pesan konfigurasi, bukan error 500.
6. Pastikan potongan tidak dikirim ke browser pada halaman siswa (hanya dipakai
   server).

---

## 6. Urutan pengerjaan yang disarankan

| Urutan | Fitur | Alasan |
|---|---|---|
| 1 | Rekap kehadiran | Tidak menyentuh skema, cepat terasa manfaatnya, risiko rendah. |
| 2 | Pengumuman kelas | Satu tabel baru, tidak bergantung fitur lain. |
| 3 | Identitas siswa (PIN) | Fondasi untuk timer keras dan riwayat yang andal. Sebaiknya sebelum fitur 2 (jadwal) bila timer ingin langsung keras. |
| 4 | Kuis berjadwal + timer | Tahap lunak dulu; timer keras setelah PIN terpasang. |
| 5 | AI dari PDF | Paling besar; butuh ekstraksi, gerbang mutu, dan pengujian isi. |

Bila ingin manfaat tercepat tanpa menyentuh skema sama sekali, kerjakan fitur 1
lebih dulu. Bila prioritasnya memperbaiki keandalan nilai, kerjakan fitur 4
(PIN) sebelum fitur 2.

---

## 7. Keputusan yang perlu pemilik proyek

1. Persentase kehadiran dihitung dari status tercatat saja (usulan), atau hari
   tanpa catatan dianggap alfa?
2. Rekap kehadiran cukup per bulan, atau perlu rentang tanggal bebas?
3. Pengumuman cukup teks biasa, atau perlu lampiran/gambar?
4. Timer kuis cukup lunak dulu, atau langsung keras (butuh tabel `kuis_sesi`)?
5. PIN kuis wajib untuk semua siswa, atau boleh bertahap (siswa tanpa kode
   tetap bisa mengerjakan)?
6. Untuk teks PDF: setuju menambah dependensi Node (`unpdf`/`pdfjs-dist`) untuk
   ekstraksi saat unggah, atau cukup lewat skrip offline dulu?
7. Apakah potongan teks buku boleh disimpan di database (bukan di Storage)?
8. Apakah soal AI dari PDF perlu menampilkan nomor halaman di pembahasan?

---

## 8. Catatan implementasi bersama

- Jalankan ulang `supabase/schema.sql` setelah perubahan; semua perintah baru
  harus idempotent.
- Setiap server action baru wajib memeriksa `punyaAkses()` sendiri, karena
  action dapat dipanggil langsung tanpa membuka halaman.
- Jangan pernah mengirim teks buku, kode siswa, atau kunci jawaban ke browser
  siswa.
- Tidak ada dependensi baru untuk fitur 1–4. Fitur 5 hanya menambah dependensi
  bila jalur B dipilih dan disetujui.
- Setelah fitur selesai: perbarui `status.md` (bagian "Yang Sudah Selesai" dan
  "Rute yang Tersedia"), catat keputusan di `rencana.md`, lalu tambahkan
  langkah pengujian manual di `testing.md`.
