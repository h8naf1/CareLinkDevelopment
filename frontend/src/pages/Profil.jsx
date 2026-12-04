import { Link, useNavigate } from 'react-router-dom'
import { UserCircle } from 'lucide-react'
import { auth } from '../services/api'

/**
 * Kerangka Profil Kesehatan (KB-02).
 * TODO (Sprint 1): ambil & simpan profil_kesehatan + pengaturan privasi per butir data,
 * upload foto ke MinIO (tampilkan placeholder bila gagal).
 */
export default function Profil() {
  const navigate = useNavigate()

  if (!auth.sudahLogin()) {
    return (
      <div className="rounded-xl bg-white p-6 text-center shadow">
        <UserCircle className="mx-auto text-slate-300" size={64} />
        <p className="mt-2">Masuk untuk mengelola profil kesehatan Anda.</p>
        <Link to="/login" className="mt-4 inline-block rounded-lg bg-red-600 px-5 py-2 font-semibold text-white">
          Masuk
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-4 rounded-xl bg-white p-6 shadow">
      <h1 className="text-xl font-bold">Profil Kesehatan</h1>
      <p className="text-sm text-slate-500">Form profil kesehatan & privasi akan dibuat di Sprint 1 (KB-02).</p>
      <button
        type="button"
        onClick={() => {
          auth.hapusToken()
          navigate('/login')
        }}
        className="rounded-lg border px-4 py-2 text-sm"
      >
        Keluar
      </button>
    </div>
  )
}
