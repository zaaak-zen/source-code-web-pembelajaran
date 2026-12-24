import { punyaAkses } from "@/lib/guru/akses";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  if (!(await punyaAkses())) {
    return Response.json({ error: "Harus login sebagai guru." }, { status: 401 });
  }

  const base = (process.env.AI_BASE_URL ?? "").replace(/\/+$/, "");
  const mulai = Date.now();

  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.AI_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL,
        messages: [
          { role: "system", content: "Anda membuat soal kuis yang akurat." },
          {
            role: "user",
            content:
              'Susun 2 soal pilihan ganda tentang komputer. Kembalikan hanya JSON: {"soal":[{"pertanyaan":"...","pilihan":["a","b","c","d"],"jawaban":0,"pembahasan":"..."}]}',
          },
        ],
        temperature: 0.4,
        max_tokens: 3000,
      }),
      signal: AbortSignal.timeout(55000),
      cache: "no-store",
    });

    const teks = await res.text();
    let json = null;
    try {
      json = JSON.parse(teks);
    } catch {}

    return Response.json({
      status: res.status,
      contentType: res.headers.get("content-type"),
      durasiMs: Date.now() - mulai,
      panjangBalasan: teks.length,
      bisaDibacaSebagaiJson: Boolean(json),
      finishReason: json?.choices?.[0]?.finish_reason ?? null,
      awalBalasan: teks.slice(0, 800),
    });
  } catch (error) {
    return Response.json({
      gagal: error?.name ?? "Error",
      pesan: String(error?.message ?? "").slice(0, 200),
      durasiMs: Date.now() - mulai,
    });
  }
}