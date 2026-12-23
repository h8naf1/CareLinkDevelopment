import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Info, Plus } from 'lucide-react'
import { Catatan, Kolom, KolomSandi, Tombol } from '../components/ui.jsx'
import { pesanError } from '../services/api'
import { masuk } from '../services/sesi'

/** Desain 01: Masuk (KB-01) lewat POST /api/login. */
export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [sandi, setSandi] = useState('')
  const [ingat, setIngat] = useState(true)
  const [memuat, setMemuat] = useState(false)
  const [galat, setGalat] = useState('')

  async function kirim(e) {
    e.preventDefault()
    setMemuat(true)
    setGalat('')
    try {
      await masuk({ email: email.trim(), password: sandi, ingat })
      toast.success('Berhasil masuk')
      navigate('/')
    } catch (error) {
      setGalat(pesanError(error))
    } finally {
      setMemuat(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col gap-6 bg-white px-6 py-12 sm:border-x">
      <div className="text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-utama text-white">
          <Plus size={30} strokeWidth={3} aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-3xl font-extrabold">CareLink</h1>
        <p className="text-redup">Bantuan pertama dari orang di sekitarmu</p>
      </div>

      <form onSubmit={kirim} className="space-y-5">
        <Kolom label="Email" id="email" type="email" required autoComplete="email" placeholder="nama@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <KolomSandi id="sandi" required autoComplete="current-password" value={sandi} onChange={(e) => setSandi(e.target.value)} error={galat} />
        <div className="flex items-center justify-between gap-3">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2">
            <input type="checkbox" checked={ingat} onChange={(e) => setIngat(e.target.checked)} className="size-5 accent-utama" />
            Ingat saya
          </label>
          <span className="text-right text-sm text-redup">Lupa kata sandi: segera hadir</span>
        </div>
        <Tombol type="submit" className="w-full" disabled={memuat}>{memuat ? 'Memeriksa akun' : 'Masuk ke Akun'}</Tombol>
      </form>

      <div className="flex items-center gap-3 text-sm text-redup before:h-px before:flex-1 before:bg-garis after:h-px after:flex-1 after:bg-garis">atau masuk dengan</div>

      <button type="button" disabled className="flex min-h-12 items-center justify-center gap-3 rounded-xl bg-lembut px-4 font-semibold text-redup">
        <LogoGoogle /> Google (segera hadir)
      </button>

      <p className="text-center text-redup">
        Belum punya akun?{' '}
        <Link to="/register" className="inline-flex min-h-11 items-center font-semibold text-utama underline">Daftar sekarang</Link>
      </p>

      <Catatan warna="kuning" ikon={Info}>
        CareLink tidak menggantikan layanan darurat resmi. Untuk kondisi berat, telepon 119.{' '}
        <Link to="/panduan-119" className="font-semibold underline">Buka panduan darurat tanpa masuk</Link>
      </Catatan>
    </main>
  )
}

function LogoGoogle() {
  return (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.1 5.3-4.6 7l7.6 5.9c4.4-4.1 6.7-10.1 6.7-17.4z" />
      <path fill="#FBBC05" d="M10.5 28.6c-.5-1.5-.8-3-.8-4.6s.3-3.1.8-4.6l-7.9-6.2C.9 16.5 0 20.1 0 24s.9 7.500 2.600 10.800l7.900-6.200z" />
      <path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.600-5.900c-2.100 1.400-4.900 2.300-8.300 2.300-6.300 0-11.600-4.200-13.500-10l-7.900 6.200C6.500 42.600 14.600 48 24 48z" />
    </svg>
  )
}
