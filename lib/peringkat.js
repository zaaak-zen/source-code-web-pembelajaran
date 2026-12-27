// Awal hari dan awal minggu (Senin) menurut WIB.
const WIB = 7 * 3600000;
export function batasPeriode(kini = Date.now()) {
  const t = new Date(kini + WIB);
  const hari = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()) - WIB;
  const minggu = hari - ((t.getUTCDay() + 6) % 7) * 86400000;
  return { hari, minggu };
}

// 10 teratas hari ini dan minggu ini. Dengan "kunci", hanya nilai terbaik
// tiap kunci yang dihitung, supaya mengulang kuis tidak menumpuk poin.
export function peringkatPeriode(baris, kunci) {
  const { hari, minggu } = batasPeriode();
  const susun = (sejak) => {
    const nilai = new Map();
    baris.forEach((b, i) => {
      if (Date.parse(b.dibuat_pada) < sejak) return;
      const k = JSON.stringify([b.nama, kunci ? kunci(b) : i]);
      if (!nilai.has(k) || b.skor > nilai.get(k).skor) nilai.set(k, b);
    });
    const total = {};
    for (const b of nilai.values()) total[b.nama] = (total[b.nama] ?? 0) + b.skor;
    return Object.entries(total).sort((a, b) => b[1] - a[1]).slice(0, 10);
  };
  return { harian: susun(hari), mingguan: susun(minggu) };
}
