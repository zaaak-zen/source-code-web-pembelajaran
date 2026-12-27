import siteConfig from "@/config/site";

// Membuat web bisa dipasang di HP. Sengaja tanpa service worker, supaya tidak
// ada halaman lama atau data akun yang tersimpan di HP.
export default function manifest() {
  return {
    id: "/",
    name: `${siteConfig.name} — ${siteConfig.tagline}`,
    short_name: siteConfig.name,
    description: siteConfig.description,
    lang: siteConfig.language,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f4f0e6",
    theme_color: "#f4f0e6",
    icons: [
      { src: "/ikon/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/ikon/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/ikon/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
