import { bacaTokenKuis } from "@/lib/kuis/token";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/*
 * Periksa satu jawaban. Pilihan pertama disimpan di `kuis_jawab` dan tidak bisa
 * diganti; penilaian akhir memakai catatan ini.
 */
const gagal = (error, status) => Response.json({ error }, { status });

export async function POST(request) {
  const { token, nomor, pilihan } = (await request.json().catch(() => null)) ?? {};
  const data = bacaTokenKuis(token);
  const soal = data?.id && Number.isInteger(nomor) ? data.soal?.[nomor] : null;

  if (!soal || !Number.isInteger(pilihan) || pilihan < 0 || pilihan > 3) {
    return gagal("Sesi kuis tidak valid. Buat soal baru.", 400);
  }

  const supabase = createSupabaseServerClient();
  if (!supabase) return gagal("Kuis belum dikonfigurasi.", 503);

  let dipakai = pilihan;
  const { error } = await supabase
    .from("kuis_jawab")
    .insert({ token_id: data.id, nomor, pilihan });

  // Catat benar/salah sekali saja, untuk halaman "Soal sering salah".
  if (!error) {
    const { error: galat } = await supabase.from("jawaban_soal").insert({
      kelas: data.kelas, materi: data.materi, pertanyaan: soal.pertanyaan, benar: pilihan === soal.jawaban,
    });
    if (galat) console.error("Statistik soal:", galat.message);
  }

  if (error?.code === "23505") {
    const lama = await supabase
      .from("kuis_jawab")
      .select("pilihan")
      .eq("token_id", data.id)
      .eq("nomor", nomor)
      .maybeSingle();
    if (!lama.data) return gagal("Jawaban gagal diperiksa. Coba lagi.", 500);
    dipakai = lama.data.pilihan;
  } else if (error) {
    console.error("Kuis: gagal menyimpan jawaban.", error.message);
    return gagal("Jawaban gagal diperiksa. Coba lagi.", 500);
  }

  return Response.json({
    pilihan: dipakai,
    benar: dipakai === soal.jawaban,
    jawaban: soal.jawaban,
    pembahasan: soal.pembahasan,
  });
}
