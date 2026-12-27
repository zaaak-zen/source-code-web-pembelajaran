"use client";

import { useState } from "react";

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
        <p key={nama}>{i + 1}. {nama} · {skor} {satuan}</p>
      ))}
    </div>
  );
}
