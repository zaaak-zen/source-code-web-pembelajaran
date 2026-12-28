import { dariCache } from "@/lib/cache/tembol";
import { muridBerlencana } from "@/lib/kelas/peran";

export const petaPeran = (db, kelas) =>
  dariCache(`peran:${kelas}`, 60, async () =>
    Object.fromEntries((await muridBerlencana(db, kelas)).map((m) => [m.nama, m.lencana])));
