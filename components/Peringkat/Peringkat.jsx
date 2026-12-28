"use client";

import { useState } from "react";
import { PERAN } from "@/lib/kelas/peran";

export default function Peringkat({ data, satuan }) {
  const [periode, setPeriode] = useState("harian");
  if (!data) return null;
  return (
    <div style={{ textAlign: "center", margin: "1rem 0" }}>
      <h3>Peringkat Kelas</h3>
      {[["harian", "Hari ini"], ["mingguan", "Minggu ini"]].map(([k, nama]) => (
        <button key={k} type="button" className="btn btnSecondary btnSm" aria-pressed={periode === k}
          style={{ margin: 4, fontWeight: periode === k ? 700 : 400 }} onClick={() => setPeriode(k)}>
          {nama}
        </button>
      ))}
      {data[periode].length === 0 && <p>Belum ada skor.</p>}
      {data[periode].map(([nama, skor], i) => (
        <p key={nama}>
          {i + 1}. {nama}
          {data.peran?.[nama]?.map((k) => (
            <svg key={k} viewBox="0 0 8 8" width="14" height="14" shapeRendering="crispEdges" role="img" aria-label={PERAN[k].nama}
              style={{ marginLeft: 6, verticalAlign: "-2px", padding: 2, background: PERAN[k].warna, color: "#161512" }}>
              <title>{PERAN[k].nama}</title>
              <path d={PERAN[k].ikon} fill="currentColor" />
            </svg>
          ))}
          {" "}· {skor} {satuan}
        </p>
      ))}
    </div>
  );
}
