"use client";

import { useEffect, useState } from "react";

const AWAL = {
  html: "<h1>Halo, Warung Kode!</h1>\n<button id=\"tombol\">Klik aku</button>",
  css: "body { font-family: sans-serif; }\nh1 { color: tomato; }",
  js: "document.getElementById(\"tombol\").onclick = () => alert(\"Berhasil!\");",
};
const LABEL = { html: "HTML", css: "CSS", js: "JavaScript" };
const KUNCI = "editor-kode";

/* Aturan isi: kode inline boleh, semua sambungan ke internet ditolak. */
const ATURAN =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; frame-src 'none'";

const amankan = (teks) => teks.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

/*
 * Dua lapis kotak. Kotak luar memegang aturan, kotak dalam menjalankan kode
 * siswa. Karena aturannya ada di kotak luar, kode di dalam juga tidak bisa
 * "pindah halaman" ke situs lain untuk mengirim data.
 */
const susun = ({ html, css, js }) => {
  const dalam = `<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style>${html}<script>${js}<\/script>`;

  return `<!doctype html><meta http-equiv="Content-Security-Policy" content="${ATURAN}"><style>html,body,iframe{margin:0;border:0;width:100%;height:100%;display:block}</style><iframe sandbox="allow-scripts allow-modals" srcdoc="${amankan(dalam)}"></iframe>`;
};

export default function Editor() {
  const [kode, setKode] = useState(AWAL);
  const [tab, setTab] = useState("html");
  const [hasil, setHasil] = useState("");
  // Dinaikkan tiap Jalankan, supaya kode yang sama bisa diulang.
  const [putaran, setPutaran] = useState(0);

  // Lanjutkan kode terakhir di HP ini.
  useEffect(() => {
    try {
      const lama = JSON.parse(localStorage.getItem(KUNCI));
      if (lama) setKode({ ...AWAL, ...lama });
    } catch {
      // Penyimpanan tidak tersedia: mulai dari contoh.
    }
  }, []);

  function simpan(baru) {
    setKode(baru);
    try {
      localStorage.setItem(KUNCI, JSON.stringify(baru));
    } catch {
      // Tidak tersimpan, editor tetap jalan.
    }
  }

  return (
    <div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
        {Object.keys(LABEL).map((k) => (
          <button
            key={k}
            type="button"
            className={tab === k ? "btn btnPrimary btnSm" : "btn btnSecondary btnSm"}
            onClick={() => setTab(k)}
          >
            {LABEL[k]}
          </button>
        ))}
      </div>

      <textarea
        aria-label={`Kode ${LABEL[tab]}`}
        value={kode[tab]}
        onChange={(e) => simpan({ ...kode, [tab]: e.target.value })}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        style={{
          width: "100%",
          minHeight: 260,
          padding: 12,
          fontFamily: "Consolas, ui-monospace, monospace",
          fontSize: 16,
          background: "var(--color-surface)",
          color: "var(--color-text)",
          border: "var(--rule-strong)",
        }}
      />

      <div style={{ display: "flex", gap: 8, margin: "8px 0" }}>
        <button type="button" className="btn btnPrimary" onClick={() => {
          setHasil(susun(kode));
          setPutaran((n) => n + 1);
        }}>
          ▶ Jalankan
        </button>
        <button
          type="button"
          className="btn btnGhost"
          onClick={() => {
            if (window.confirm("Hapus kodemu dan kembali ke contoh?")) {
              simpan(AWAL);
              setHasil("");
            }
          }}
        >
          Mulai ulang
        </button>
      </div>

      {/* sandbox tanpa allow-same-origin: kode siswa tidak bisa menyentuh
          cookie atau data web ini. */}
      <iframe
        key={putaran}
        title="Hasil kode"
        sandbox="allow-scripts allow-modals"
        srcDoc={hasil}
        style={{ width: "100%", height: 360, background: "#fff", border: "var(--rule-strong)" }}
      />
    </div>
  );
}
