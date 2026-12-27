import { createSupabaseServerClient } from "@/lib/supabase/server";

/*
 * Ambil cuplikan teks PDF satu materi, tersebar dari awal sampai akhir bab.
 * Titik mulainya acak supaya soal yang dibuat ulang tidak itu-itu saja.
 */
export async function cuplikanTeksPdf(materiId, jumlah = 14) {
  const supabase = createSupabaseServerClient();
  if (!supabase || !materiId) return [];

  const { data, error } = await supabase
    .from("materi_teks")
    .select("halaman, isi")
    .eq("materi_id", materiId)
    .order("urutan", { ascending: true });

  if (error) {
    console.error("Materi: gagal membaca teks PDF.", error.message);
    return [];
  }

  const jarak = Math.max(1, data.length / jumlah);
  const mulai = Math.random() * jarak;
  const hasil = [];

  for (let i = mulai; i < data.length && hasil.length < jumlah; i += jarak) {
    hasil.push(data[Math.floor(i)]);
  }

  return hasil;
}
