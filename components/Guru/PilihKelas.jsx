/* Pilihan kelas, bentuknya sama dengan saringan di halaman Rekap nilai. */
export default function PilihKelas({ kelas, pilih }) {
  return (
    <form className="absenToolbar" method="get">
      <div className="authField">
        <label className="authLabel" htmlFor="kelas">Kelas</label>
        <select id="kelas" name="kelas" className="authInput" defaultValue={pilih}>
          {kelas.map((k) => <option key={k.slug} value={k.slug}>{k.nama}</option>)}
        </select>
      </div>
      <button className="btn btnSecondary" type="submit">Tampilkan</button>
    </form>
  );
}
