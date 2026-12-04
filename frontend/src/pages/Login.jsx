import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { HeartPulse } from 'lucide-react'
import { api, auth, pesanError } from '../services/api'

/**
 * Kerangka Login (KB-01).
 * TODO (Sprint 1): sesuaikan endpoint & bentuk respons dengan kontrak REST API
 * (rencana: POST /api/login -> { token, user }).
 */
export default function Login() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [memuat, setMemuat] = useState(false)

  async function kirim(e) {
    e.preventDefault()
    setMemuat(true)
    try {
      const { data } = await api.post('/login', form)
      auth.simpanToken(data.token)
      toast.success('Berhasil masuk')
      navigate('/')
    } catch (error) {
      toast.error(pesanError(error))
    } finally {
      setMemuat(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center p-6">
      <HeartPulse className="mx-auto text-red-600" size={40} />
      <h1 className="mt-2 text-center text-2xl font-bold">Masuk ke CareLink</h1>

      <form onSubmit={kirim} className="mt-6 space-y-3">
        <input
          type="email"
          required
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="w-full rounded-lg border p-3"
        />
        <input
          type="password"
          required
          placeholder="Kata sandi"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          className="w-full rounded-lg border p-3"
        />
        <button
          disabled={memuat}
          className="w-full rounded-lg bg-red-600 py-3 font-semibold text-white disabled:opacity-50"
        >
          {memuat ? 'Memproses...' : 'Masuk'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm">
        Belum punya akun?{' '}
        <Link to="/register" className="font-semibold text-red-600">
          Daftar
        </Link>
      </p>
      <Link to="/panduan-119" className="mt-6 text-center text-sm text-slate-500 underline">
        Darurat? Buka panduan & telepon 119 tanpa login
      </Link>
    </div>
  )
}
