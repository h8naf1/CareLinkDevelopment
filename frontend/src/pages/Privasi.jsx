import { HalamanDetail } from '../components/Layout.jsx'

/** Isi halaman ini harus cocok dengan perilaku kode. Perbarui setiap ada API baru. */
const ISI = [
  ['Lokasi', 'Koordinatmu dikirim ke server CareLink untuk mencari fasilitas kesehatan, lalu diteruskan ke OpenStreetMap (Overpass). Saat kamu membuka detail fasilitas, koordinat juga dikirim ke layanan rute OSRM. Lokasi tidak dibagikan ke pengguna lain.'],
  ['Pertanyaan ke AI', 'Pertanyaanmu dikirim ke server CareLink dan, bila AI aktif, ke penyedia AI. Panduan yang dihasilkan disimpan di server. Jangan menulis nama atau data pribadi korban.'],
  ['Akun, profil kesehatan, dan riwayat', 'Untuk saat ini hanya tersimpan di browser ini dan tidak dikirim ke server. Semuanya terhapus saat kamu menekan Keluar.'],
  ['Kata sandi', 'Halaman masuk masih simulasi. Kata sandi tidak disimpan dan tidak dikirim.'],
]

export default function Privasi() {
  return (
    <HalamanDetail judul="Privasi & data" kembali="/profil">
      <p className="text-redup">Penjelasan ini untuk versi pengembangan CareLink, belum menjadi kebijakan privasi resmi.</p>
      {ISI.map(([judul, isi]) => (
        <section key={judul}>
          <h2 className="text-lg font-bold">{judul}</h2>
          <p className="mt-1">{isi}</p>
        </section>
      ))}
    </HalamanDetail>
  )
}
