import Editor from "@/components/Editor/Editor";

export const metadata = { title: "Editor Kode" };

export default function EditorPage() {
  return (
    <main id="main-content" className="page">
      <section className="content-section">
        <div className="container">
          <h1 className="page-title">Editor Kode</h1>
          <p className="page-lead">
            Tulis HTML, CSS, dan JavaScript, lalu tekan Jalankan. Kodemu
            tersimpan di perangkat ini.
          </p>
          <Editor />
        </div>
      </section>
    </main>
  );
}
