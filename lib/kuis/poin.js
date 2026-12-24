export const DETIK_PER_SOAL = 20;

/*
 * Poin hanya untuk keseruan, tidak masuk papan skor.
 * Benar = 100 poin + 5 per detik tersisa. Benar 3x beruntun atau lebih = +50.
 */
export function hitungPoin(hasil, sisaSaatJawab) {
  let poin = 0;
  let combo = 0;
  let comboTerbaik = 0;

  hasil.forEach((item, index) => {
    if (!item.benar) {
      combo = 0;
      return;
    }
    combo += 1;
    comboTerbaik = Math.max(comboTerbaik, combo);
    poin += 100 + 5 * (sisaSaatJawab[index] ?? 0) + (combo >= 3 ? 50 : 0);
  });

  return { poin, comboTerbaik };
}
