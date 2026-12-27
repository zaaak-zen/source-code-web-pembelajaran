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
      style={{
        backgroundImage: `url(/sprite/${sprite}/${gerak}.png)`,
        backgroundSize: `${n * 100}% 100%`,
        animation: `${s.bingkai} ${n * (sekali ? 0.11 : 0.13)}s steps(${n}, jump-none) ${jeda}s ${sekali ? "1 both" : "infinite"}`,
        transform: `scaleX(${arah * p.hadap})`,
        marginBottom: `calc(var(--u) * -${1 - p.kaki})`,
        filter: warna,
      }}
    />
  );
}
