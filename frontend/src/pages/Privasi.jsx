import { HalamanDetail } from '../components/Layout.jsx'

/** Isi halaman ini harus cocok dengan perilaku kode. Perbarui setiap ada API baru. */
const ISI = [
  ['Lokasi', 'Koordinatmu dikirim ke server CareLink untuk mencari fasilitas kesehatan, lalu diteruskan ke OpenStreetMap (Overpass). Saat kamu membuka detail fasilitas, koordinat juga dikirim ke layanan rute OSRM.'],
  ['Saat meminta bantuan', 'Lokasi dan jenis kondisimu dikirim ke semua pengguna CareLink yang sedang masuk, supaya yang terdekat bisa datang. Nama, nomor HP, catatan, dan info kesehatan yang kamu izinkan hanya terlihat oleh penolong yang menerima permintaanmu, selama permintaan masih aktif.'],
  ['Saat membantu', 'Selama menuju lokasi, posisimu dikirim berkala ke orang yang kamu bantu.'],
  ['Pertanyaan ke AI', 'Pertanyaanmu dikirim ke server CareLink dan, bila AI aktif, ke penyedia AI. Panduan yang dihasilkan disimpan di server. Jangan menulis nama atau data pribadi korban.'],
  ['Akun dan profil kesehatan', 'Tersimpan di server CareLink. Kata sandi disimpan dalam bentuk hash, bukan teks asli.'],
  ['Riwayat dan pengaturan radius', 'Hanya tersimpan di browser ini dan terhapus saat kamu menekan Keluar.'],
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
