# Ekstrak teks PDF bab menjadi potongan siap pakai untuk tanya AI dan soal.
#
# Sumber: 4 PDF bab di folder materi/.
# Keluaran: laporan mutu di layar, dan (dengan --simpan) data/teks-pdf.json
# berisi potongan per halaman yang siap dimasukkan ke tabel `materi_teks`
# (lihat usulan-fitur.md bagian 5).
#
#   python -I scripts/ekstrak-teks-pdf.py
#   python -I scripts/ekstrak-teks-pdf.py --contoh 3
#   python -I scripts/ekstrak-teks-pdf.py --bab 1
#   python -I scripts/ekstrak-teks-pdf.py --periksa
#   python -I scripts/ekstrak-teks-pdf.py --simpan
#
# Kenapa memakai extraction_mode="layout":
# `pypdf` mode bawaan menyisipkan spasi di tengah kata pada teks yang
# dijustify ("pent ing", "teknolo gi"). Hasil uji scripts/banding-ekstraksi.py
# menunjukkan mode "layout" tidak lagi menghasilkan pola rusak itu pada keempat
# bab, sehingga tidak perlu pustaka tambahan (PyMuPDF/pdfplumber).
#
# Skrip ini TIDAK menyentuh database maupun Storage.
import json
import logging
import re
import sys
from pathlib import Path

from pypdf import PdfReader

logging.disable(logging.WARNING)

ROOT = Path(__file__).resolve().parent.parent
FOLDER_BAB = ROOT / "materi"
KELUARAN = ROOT / "data" / "teks-pdf.json"

arg = sys.argv[1:]
SIMPAN = "--simpan" in arg
PERIKSA = "--periksa" in arg
JUMLAH_CONTOH = 2
BAB_FILTER = None
if "--contoh" in arg:
    JUMLAH_CONTOH = int(arg[arg.index("--contoh") + 1])
if "--bab" in arg:
    BAB_FILTER = int(arg[arg.index("--bab") + 1])

BAB = [
    {
        "nomor": 1,
        "slug": "informatika-bab-1",
        "judul": "Bab 1 — Data, Informasi, dan Validasinya",
        "berkas": "Bab_1_Data_Informasi_dan_Validasinya.pdf",
    },
    {
        "nomor": 2,
        "slug": "informatika-bab-2",
        "judul": "Bab 2 — Algoritma dan Struktur Data",
        "berkas": "Bab_2_Algoritma_dan_Struktur_Data.pdf",
    },
    {
        "nomor": 3,
        "slug": "informatika-bab-3",
        "judul": "Bab 3 — Teknologi dan Budaya Digital",
        "berkas": "Bab_3_Teknologi_dan_Budaya_Digital.pdf",
    },
    {
        "nomor": 4,
        "slug": "informatika-bab-4",
        "judul": "Bab 4 — Keamanan dan Manajemen Informasi",
        "berkas": "Bab_4_Keamanan_dan_Manajemen_Informasi.pdf",
    },
]

# Kata uji dari scripts/banding-ekstraksi.py. Dipakai untuk memastikan mode
# "layout" tetap bersih setelah pembersihan tambahan di sini.
UJI = [
    ("dasar-dasar", "dasar-das ar"),
    ("buku", "b uku"),
    ("iklim", "ik lim"),
    ("tidak", "tid ak"),
    ("menganalisisnya", "menganali sisnya"),
    ("berinteraksi", "berin teraksi"),
    ("perkembangan", "perkembang an"),
    ("penting", "pent ing"),
    ("lunaknya", "lu naknya"),
    ("teknologi", "teknolo gi"),
]

# Header berjalan dan nomor halaman dibuang agar tidak mendominasi konteks AI.
POLA_HEADER = re.compile(r"^\s*Bab\s+\d{1,2}\b[^\n]{0,80}\d{1,3}\s*$", re.M)
POLA_NOMOR = re.compile(r"^\s*\d{1,3}\s*$", re.M)
POLA_ROMAWI = re.compile(r"^\s*[ivxlcdm]{1,5}\s*$", re.M)
POLA_TITIK = re.compile(r"\.{4,}")

# Satu potongan sekitar 1.200 karakter; tumpang tindih 150 karakter supaya
# kalimat di batas potongan tidak hilang saat dipilih untuk konteks AI.
MAKS_POTONGAN = 1200
TUMPANG_TINDIH = 150


def sambung_hubung(cocok):
    """
    Menyambung kata yang terpotong di akhir baris.

    Pemutusan biasa ("teknolo-" + "gi") disambung tanpa tanda hubung. Kata
    ulang ("dasar-" + "dasar") tetap memakai tanda hubung karena kedua
    bagiannya sama.
    """
    depan, belakang = cocok.group(1), cocok.group(2)

    if depan.lower() == belakang.lower():
        return f"{depan}-{belakang}"

    return depan + belakang


def bersihkan(teks):
    """Rapikan teks satu halaman hasil mode layout."""
    teks = teks.replace("­", "")  # soft hyphen
    teks = teks.replace("ﬁ", "fi").replace("ﬂ", "fl")
    teks = re.sub(r"(\w+)-\s*\n\s*(\w+)", sambung_hubung, teks)
    teks = POLA_HEADER.sub("", teks)
    teks = POLA_TITIK.sub(" ", teks)
    teks = POLA_NOMOR.sub("", teks)
    teks = POLA_ROMAWI.sub("", teks)
    # Baris visual digabung menjadi paragraf; spasi berlebih dirapikan.
    teks = re.sub(r"[ \t]+", " ", teks)
    teks = re.sub(r"\n{2,}", "\n", teks)
    teks = re.sub(r"\s*\n\s*", " ", teks)
    teks = re.sub(r" {2,}", " ", teks)

    return teks.strip()


def potong(teks, maks=MAKS_POTONGAN, tumpang=TUMPANG_TINDIH):
    """
    Bagi teks halaman menjadi potongan yang berakhir di batas kalimat bila
    memungkinkan. Potongan tidak pernah melintasi halaman, sehingga nomor
    halaman pada setiap potongan selalu tepat.
    """
    teks = re.sub(r"\s+", " ", teks).strip()
    hasil = []
    mulai = 0

    while mulai < len(teks):
        akhir = min(len(teks), mulai + maks)

        if akhir < len(teks):
            batas = max(
                teks.rfind(". ", mulai + maks // 2, akhir),
                teks.rfind("? ", mulai + maks // 2, akhir),
                teks.rfind("! ", mulai + maks // 2, akhir),
            )

            if batas != -1:
                akhir = batas + 1
            else:
                spasi = teks.rfind(" ", mulai + maks // 2, akhir)
                if spasi != -1:
                    akhir = spasi

        bagian = teks[mulai:akhir].strip()
        if bagian:
            hasil.append(bagian)

        if akhir >= len(teks):
            break

        mulai = max(akhir - tumpang, mulai + 1)

    return hasil


def ukur_mutu(teks):
    """Perkiraan kasar kerusakan ekstraksi, sama seperti skrip lain."""
    return {
        "kataTerpecah": len(re.findall(r"\b[a-z]{4,}\s[a-z]{2,3}\b", teks)),
        "kataGanda": len(re.findall(r"\b(\w+)\s+\1\b", teks, re.I)),
    }


def uji_kata(teks):
    """Berapa kata uji yang utuh dan mana yang masih berbentuk rusak."""
    utuh = 0
    rusak = []

    for bentuk_utuh, bentuk_rusak in UJI:
        ada_utuh = re.search(rf"\b{re.escape(bentuk_utuh)}\b", teks, re.I)
        ada_rusak = re.search(re.escape(bentuk_rusak), teks, re.I)
        if ada_utuh and not ada_rusak:
            utuh += 1
        elif ada_rusak:
            rusak.append(bentuk_rusak)

    return utuh, rusak


# --- Proses ----------------------------------------------------------------
print(f"sumber: {FOLDER_BAB.relative_to(ROOT)}/\n")

hasil = []
total_karakter = 0
total_potongan = 0
total_rusak = 0

for bab in BAB:
    if BAB_FILTER is not None and bab["nomor"] != BAB_FILTER:
        continue

    jalur = FOLDER_BAB / bab["berkas"]
    if not jalur.exists():
        print(f"Bab {bab['nomor']}: BERKAS TIDAK ADA — {jalur.name}\n")
        continue

    reader = PdfReader(jalur)
    potongan = []
    halaman_teks = []

    for nomor_halaman, halaman in enumerate(reader.pages, start=1):
        mentah = halaman.extract_text(extraction_mode="layout") or ""
        teks = bersihkan(mentah)
        if not teks:
            continue

        halaman_teks.append((nomor_halaman, teks))

        for isi in potong(teks):
            potongan.append(
                {
                    "urutan": len(potongan),
                    "halaman": nomor_halaman,
                    "isi": isi,
                }
            )

    gabungan = " ".join(teks for _, teks in halaman_teks)
    mutu = ukur_mutu(gabungan)
    utuh, rusak = uji_kata(gabungan)
    total_rusak += len(rusak)

    total_karakter += len(gabungan)
    total_potongan += len(potongan)

    print(f"--- Bab {bab['nomor']}: {bab['judul']} ---")
    print(f"  berkas      {jalur.name}")
    print(f"  halaman     {len(reader.pages)}")
    print(f"  teks        {len(gabungan)} karakter -> {len(potongan)} potongan")
    print(
        f"  mutu        kataTerpecah={mutu['kataTerpecah']} "
        f"kataGanda={mutu['kataGanda']} · kata uji utuh={utuh}/10"
        + (f" · RUSAK: {rusak}" if rusak else " · BERSIH")
    )

    contoh = [
        p["isi"]
        for p in potongan
        if len(p["isi"]) > 300
    ][:JUMLAH_CONTOH]

    for i, c in enumerate(contoh, start=1):
        print(f"  contoh {i}    {c[:280]}…")

    if PERIKSA:
        pola = re.compile(r"\b[a-z]{4,}\s[a-z]{2,3}\b")
        ditemukan = 0

        print("  periksa pola 'kataTerpecah' (maks. 10, lihat konteksnya):")
        for nomor_halaman, teks in halaman_teks:
            for cocok in pola.finditer(teks):
                if ditemukan >= 10:
                    break
                awal = max(0, cocok.start() - 45)
                akhir = min(len(teks), cocok.end() + 45)
                print(f"    hlm {nomor_halaman}: …{teks[awal:akhir]}…")
                ditemukan += 1
            if ditemukan >= 10:
                break

        tengah = len(halaman_teks) // 2
        for posisi in sorted({max(0, tengah - 1), min(len(halaman_teks) - 1, tengah)}):
            nomor_halaman, teks = halaman_teks[posisi]
            print(f"  halaman {nomor_halaman}: {teks[:320]}…")

    print()

    hasil.append(
        {
            "nomor": bab["nomor"],
            "slug": bab["slug"],
            "judul": bab["judul"],
            "berkas": bab["berkas"],
            "jumlahHalaman": len(reader.pages),
            "jumlahKarakter": len(gabungan),
            "potongan": potongan,
        }
    )

print("=== RINGKASAN ===")
print(f"  total teks   {total_karakter} karakter")
print(f"  total potongan {total_potongan}")
print(f"  kata uji rusak {total_rusak} (target 0)")

if SIMPAN:
    KELUARAN.parent.mkdir(parents=True, exist_ok=True)
    KELUARAN.write_text(
        json.dumps(hasil, ensure_ascii=False, indent=1), encoding="utf-8"
    )
    print(f"\nTersimpan: {KELUARAN.relative_to(ROOT)}")
else:
    print("\n( Laporan saja. Tambahkan --simpan untuk menulis JSON. )")
