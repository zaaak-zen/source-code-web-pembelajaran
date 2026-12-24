/* Animasi selesai kuis: hujan konfeti sekali, tanpa gambar tambahan. */
const WARNA = ["#f94144", "#f8961e", "#f9c74f", "#43aa8b", "#577590", "#9b5de5"];

export default function Selesai() {
  return (
    <div
      aria-hidden="true"
      style={{ position: "fixed", inset: 0, overflow: "hidden", pointerEvents: "none", zIndex: 999 }}
    >
      <style>{`
        @keyframes jatuh { to { transform: translateY(110vh) rotate(720deg); } }
        @keyframes muncul { from { transform: scale(0.3); opacity: 0; } 60% { transform: scale(1.15); } }
        @media (prefers-reduced-motion: reduce) { .konfeti { display: none; } }
      `}</style>
      {Array.from({ length: 60 }, (_, i) => (
        <span
          key={i}
          className="konfeti"
          style={{
            position: "absolute",
            top: -20,
            left: `${(i * 37) % 100}%`,
            width: 9,
            height: 15,
            background: WARNA[i % WARNA.length],
            animation: `jatuh ${2 + (i % 5) * 0.4}s ${(i % 10) * 0.15}s linear forwards`,
          }}
        />
      ))}
    </div>
  );
}
