import { getKelasBySlug } from "@/config/education";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Daftar rombel dari tabel `rombel`; awalnya A, B, C. */
export async function daftarRombel() {
  const db = createSupabaseServerClient();
  const { data } = db ? await db.from("rombel").select("slug") : {};
  // Sebelum tabel diisi, pakai A, B, C.
  const slug = data?.length ? data.map((r) => r.slug) : ["10-a", "10-b", "10-c"];
  return [...slug].sort().map((s) => getKelasBySlug("smk", s)).filter(Boolean);
}
