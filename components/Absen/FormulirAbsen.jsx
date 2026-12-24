"use client";

/*
 * FormulirAbsen (Client Component)
 *
 * Tanggung jawab: membungkus form absensi agar nama siswa yang dipilih bisa
 * disimpan sebagai state di browser. Server action `catatKehadiranSiswa` tetap
 * yang menyimpan kehadiran, dan tetap menerima field yang sama seperti
 * sebelumnya (`kelas`, `lanjut`, `siswaId`).
 *
 * Kenapa perlu komponen klien:
 * PilihSiswa menyimpan nama terpilih sebagai state, sedangkan halaman absen
 * adalah Server Component. Tanpa pembungkus ini, pilihan tidak bisa bertahan
 * antar-render dan siswa harus memilih ulang setiap kali daftar berubah.
 *
 * Siswa hanya bisa memilih nama yang sudah ditambahkan guru.
 *
 * Server action-nya diterima lewat prop `aksi`, bukan diimpor di sini.
 * lib/kelas/absensi.js membaca cookie dan mendefinisikan server action, jadi
 * mengimpornya langsung dari Client Component akan menyeret modul server ke
 * bundel browser dan build gagal. Halaman absen (Server Component) yang
 * mengimpornya, lalu menurunkannya sebagai prop — pola yang sama dipakai
 * komponen klien lain di proyek ini.
 */

import { useState } from "react";
import { IconUser } from "@/components/Icons/Icons";
import PilihSiswa from "./PilihSiswa";

export default function FormulirAbsen({
  kelas,
  lanjut,
  daftarSiswa = [],
  namaKelas = "",
  aksi,
}) {
  const [siswaId, setSiswaId] = useState("");

  const bisaKirim = Boolean(siswaId);

  return (
    <form action={aksi}>
      <input type="hidden" name="kelas" value={kelas} />
      <input type="hidden" name="lanjut" value={lanjut} />

      <PilihSiswa
        daftarSiswa={daftarSiswa}
        nilai={siswaId}
        onPilih={setSiswaId}
        label="Pilih nama"
        namaField="siswaId"
        pesanKosong={`Belum ada nama terdaftar di ${namaKelas || "kelas ini"}. Minta guru menambahkannya.`}
        autoFokus
        // Absensi hanya menampilkan satu nama sekaligus, agar daftar nama
        // sekelas tidak terbuka di layar.
        batasTampil={1}
      />

      <button className="btn btnPrimary" type="submit" disabled={!bisaKirim}>
        <IconUser size={16} />
        Saya hadir
      </button>
    </form>
  );
}
