import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { api, auth, pesanError } from '../services/api'

/**
 * Kerangka Register (KB-01).
 * TODO (Sprint 1): sesuaikan field & endpoint dengan kontrak REST API
 * (rencana: POST /api/register -> { token, user }).
 */
export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', password_confirmation: '' })
  const [memuat, setMemuat] = useState(false)

  const ubah = (kunci) => (e) => setForm({ ...form, [kunci]: e.target.value })

  async function kirim(e) {
    e.preventDefault()
    setMemuat(true)
    try {
      const { data } = await api.post('/register', form)
      auth.simpanToken(data.token)
      toast.success('Akun berhasil dibuat')
      navigate('/')
    } catch (error) {
      toast.error(pesanError(error))
    } finally {
      setMemuat(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center p-6">
      <h1 className="text-center text-2xl font-bold">Daftar CareLink</h1>

      <form onSubmit={kirim} className="mt-6 space-y-3">
        <input required placeholder="Nama lengkap" value={form.name} onChange={ubah('name')} className="w-full rounded-lg border p-3" />
        <input type="email" required placeholder="Email" value={form.email} onChange={ubah('email')} className="w-full rounded-lg border p-3" />
        <input type="password" required minLength={8} placeholder="Kata sandi" value={form.password} onChange={ubah('password')} className="w-full rounded-lg border p-3" />
        <input type="password" required placeholder="Ulangi kata sandi" value={form.password_confirmation} onChange={ubah('password_confirmation')} className="w-full rounded-lg border p-3" />
        <button disabled={memuat} className="w-full rounded-lg bg-red-600 py-3 font-semibold text-white disabled:opacity-50">
          {memuat ? 'Memproses...' : 'Daftar'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm">
        Sudah punya akun?{' '}
        <Link to="/login" className="font-semibold text-red-600">
          Masuk
        </Link>
      </p>
    </div>
  )
}
