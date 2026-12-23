import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Bandage, Droplet, Lock, MapPinOff, TriangleAlert, Wind, Zap } from 'lucide-react'
import { HalamanDetail } from '../components/Layout.jsx'
import { Catatan, Kolom, Tombol, Tombol119 } from '../components/ui.jsx'
import { pesanError } from '../services/api'
import { KONDISI } from '../services/fallbackData'
import { useLokasi } from '../services/lokasi.jsx'
import { buatPermintaan, useSesi } from '../services/sesi'

const IKON = { sesak_napas: Wind, alergi_berat: TriangleAlert, gula_darah_rendah: Droplet, kejang: Zap, lainnya: Bandage }

/** Desain 05: pilih kondisi darurat lalu kirim SOS ke core-service (KB-03). */
export default function Darurat() {
  const navigate = useNavigate()
  const { akun, siap, permintaan } = useSesi()
  const { pusat, status, diizinkan, minta } = useLokasi(true)
  const [kondisi, setKondisi] = useState(KONDISI[0].id)
  const [catatan, setCatatan] = useState('')
  const [mengirim, setMengirim] = useState(false)

  // Lokasi cadangan (Kampus UII) tidak boleh dikirim sebagai lokasi korban
  const lokasiSiap = status === 'aktif'

  if (siap && !akun) return <Navigate to="/login" replace />
  if (permintaan?.status === 'mencari' || permintaan?.status === 'menuju') return <Navigate to="/darurat/status" replace />

  async function kirim(e) {
    e.preventDefault()
    if (!lokasiSiap) {
      toast.error('Lokasimu belum terbaca. Aktifkan lokasi atau telepon 119.')
      return
    }
    setMengirim(true)
    try {
      await buatPermintaan({ kondisi, catatan: catatan.trim(), lat: pusat.lat, lng: pusat.lng })
      navigate('/darurat/status', { replace: true })
    } catch (error) {
      toast.error(pesanError(error))
    } finally {
      setMengirim(false)
    }
  }

  return (
    <HalamanDetail judul="Minta bantuan" kanan={<Tombol119 ringkas gaya="garisDarurat" ukuran="kecil" />}>
      <form onSubmit={kirim} className="space-y-6">
        <fieldset>
          <legend className="text-2xl font-bold">Apa yang kamu alami?</legend>
          <p className="mt-1 text-redup">Pilih kondisi utama agar relawan siap membantu.</p>
          <div className="mt-4 space-y-3">
            {KONDISI.map((k) => {
              const Ikon = IKON[k.id]
              return (
                <label key={k.id} className="group flex cursor-pointer items-center gap-4 rounded-2xl border-2 p-4 hover:bg-latar has-checked:border-utama has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-utama">
                  <input type="radio" name="kondisi" value={k.id} checked={kondisi === k.id} onChange={() => setKondisi(k.id)} className="sr-only" />
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-lembut group-has-checked:bg-utama group-has-checked:text-white">
                    <Ikon size={24} aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-lg font-semibold">{k.judul}</span>
                    <span className="block text-sm text-redup">{k.detail}</span>
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>

        <Kolom label="Catatan singkat (opsional)" id="catatan" maxLength={140} placeholder="Di depan perpustakaan, lantai 1" value={catatan} onChange={(e) => setCatatan(e.target.value)} />

        {!lokasiSiap && (
          <Catatan warna="kuning" ikon={MapPinOff} judul={status === 'mencari' ? 'Mencari lokasimu' : 'Lokasi belum aktif'}>
            Penolong perlu lokasimu untuk datang.{' '}
            {status !== 'mencari' && (diizinkan
              ? <button type="button" onClick={minta} className="min-h-11 font-semibold underline">Coba lagi</button>
              : 'Nyalakan izin lokasi di menu Profil.')}
          </Catatan>
        )}
        <Catatan ikon={Lock}>Penolong hanya melihat lokasi & info kesehatan yang kamu izinkan.</Catatan>

        <div className="space-y-3">
          <Tombol type="submit" gaya="darurat" className="w-full" disabled={mengirim || !lokasiSiap}>
            {mengirim ? 'Mengirim sinyal' : 'Aktifkan status bantuan'}
          </Tombol>
          <Tombol119 gaya="garisDarurat" className="w-full" />
        </div>
      </form>
    </HalamanDetail>
  )
}
