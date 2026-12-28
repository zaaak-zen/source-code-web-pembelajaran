import { getKelasBySlug } from "@/config/education";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Daftar rombel dari tabel `rombel`; A, B, C selalu ada. */
export async function daftarRombel() {
  const db = createSupabaseServerClient();
  const { data } = db ? await db.from("rombel").select("slug") : {};
  const slug = new Set(["10-a", "10-b", "10-c", ...(data ?? []).map((r) => r.slug)]);
  return [...slug].sort().map((s) => getKelasBySlug("smk", s)).filter(Boolean);
}
