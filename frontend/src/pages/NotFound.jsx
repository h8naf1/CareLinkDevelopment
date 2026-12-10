import { Tombol, Tombol119 } from '../components/ui.jsx'

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-3 p-6 text-center">
      <h1 className="text-2xl font-bold">Halaman tidak ditemukan</h1>
      <p className="mb-3 text-redup">Alamatnya mungkin salah ketik atau sudah dipindahkan.</p>
      <Tombol to="/">Kembali ke Beranda</Tombol>
      <Tombol119 gaya="garisDarurat" />
    </main>
  )
}
