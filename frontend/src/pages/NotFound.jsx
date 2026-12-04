import { Link } from 'react-router-dom'
import TombolSOS from '../components/TombolSOS.jsx'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-3xl font-bold">Halaman tidak ditemukan</h1>
      <Link to="/" className="text-red-600 underline">
        Kembali ke beranda
      </Link>
      <TombolSOS />
    </div>
  )
}
