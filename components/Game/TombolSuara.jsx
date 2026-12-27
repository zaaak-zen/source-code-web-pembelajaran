"use client";

import { useEffect, useState } from "react";
import { aturBisu, bacaBisu } from "@/lib/game/suara";

// Ikon digambar kotak demi kotak (grid 16x16) supaya serasi dengan gaya pixel.
const SPEAKER = "M1 5h3v6H1zM4 4h2v8H4zM6 2h2v12H6z";
const NYALA = "M10 6h1v4h-1zM12 4h1v8h-1zM14 2h1v12h-1z";
const MATI = "M9 5h2v2H9zM11 7h2v2h-2zM13 5h2v2h-2zM9 9h2v2H9zM13 9h2v2h-2z";

export default function TombolSuara() {
  const [bisu, setBisu] = useState(false);
  useEffect(() => setBisu(bacaBisu()), []);
  return (
    <button
      type="button"
      aria-label={bisu ? "Nyalakan suara" : "Matikan suara"}
      title={bisu ? "Nyalakan suara" : "Matikan suara"}
      onClick={() => { aturBisu(!bisu); setBisu(!bisu); }}
      style={{ display: "flex", marginLeft: "auto", marginRight: 8, padding: 8, cursor: "pointer",
        background: "#2a2150", border: "4px solid #000", color: bisu ? "#8d86ad" : "#ffd23f" }}
    >
      <svg width="24" height="24" viewBox="0 0 16 16" fill="currentColor" shapeRendering="crispEdges" aria-hidden="true">
        <path d={SPEAKER} />
        <path d={bisu ? MATI : NYALA} />
      </svg>
    </button>
  );
}
