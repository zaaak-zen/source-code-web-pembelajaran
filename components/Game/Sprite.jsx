import { PETARUNG } from "@/config/petarung";
import s from "./Game.module.css";

export default function Aktor({ sprite, gerak = "idle", arah = 1, warna = "none", jeda = 0, className = "" }) {
  const p = PETARUNG[sprite];
  const n = p.frame[gerak];
  const sekali = gerak !== "idle" && gerak !== "lari";
  return (
    <div
      key={gerak}
      className={`${s.aktor} ${className}`}
      data-sprite={sprite}
      data-isi={p.isi}
      style={{
        "--isi": p.isi,
        backgroundImage: `url(/sprite/${sprite}/${gerak}.png)`,
        backgroundSize: `${n * 100}% 100%`,
        animation: `${s.bingkai} ${sekali ? Math.min(n * 0.11, gerak === "kalah" ? 1.6 : 1) : n * 0.13}s steps(${n}, jump-none) ${jeda}s ${sekali ? "1 both" : "infinite"}`,
        transform: `scaleX(${arah * p.hadap})`,
        marginBottom: `calc(var(--u) * -${1 - p.kaki})`,
        filter: warna,
      }}
    />
  );
}
