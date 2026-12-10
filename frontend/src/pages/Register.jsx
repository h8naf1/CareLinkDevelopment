import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { BellRing, Info, MapPin } from 'lucide-react'
import { HalamanDetail } from '../components/Layout.jsx'
import { Catatan, Kolom, KolomSandi, LabelSimulasi, Saklar, Tombol, Tombol119 } from '../components/ui.jsx'
import { useLokasi } from '../services/lokasi.jsx'
import { masuk, simpanPengaturan, useSimulasi } from '../services/simulasi'

const bisaNotifikasi = 'Notification' in window

/**
 * Desain 02: Daftar & izin browser (KB-01).
 * TODO (Sprint 1): ganti masuk() dengan POST /api/register -> { token, user }.
 */
export default function Register() {
  const navigate = useNavigate()
  const { pengaturan } = useSimulasi()
  const { status, akurasi, minta } = useLokasi()
  const [form, setForm] = useState({ nama: '', email: '' })
  const [izinNotif, setIzinNotif] = useState(bisaNotifikasi ? Notification.permission : 'unsupported')

  const ubah = (kunci) => (e) => setForm({ ...form, [kunci]: e.target.value })
  const lokasiNyala = pengaturan.izinLokasi && (status === 'aktif' || status === 'mencari')

  function ubahLokasi(nyala) {
    simpanPengaturan({ izinLokasi: nyala })
    if (nyala) minta()
  }

  async function ubahNotifikasi(nyala) {
    if (!nyala) {
      toast.info('Cabut izin notifikasi lewat ikon di samping alamat situs pada browser.')
      return
    }
    setIzinNotif(await Notification.requestPermission())
  }

  function kirim(e) {
    e.preventDefault()
    masuk({ nama: form.nama.trim(), email: form.email.trim() })
    navigate('/profil/kesehatan')
  }

  return (
    <HalamanDetail judul="Buat akun" kembali="/login" kanan={<Tombol119 ringkas gaya="garisDarurat" ukuran="kecil" />}>
      <p className="text-lg text-redup">Satu akun untuk meminta dan memberi bantuan di sekitarmu.</p>
      <LabelSimulasi>Akun hanya tersimpan di browser ini. Kata sandi tidak disimpan, jadi jangan pakai yang asli.</LabelSimulasi>

      <form onSubmit={kirim} className="space-y-5">
        <Kolom label="Nama lengkap" id="nama" required autoComplete="name" value={form.nama} onChange={ubah('nama')} />
        <Kolom label="Email" id="email" type="email" required autoComplete="email" placeholder="nama@email.com" value={form.email} onChange={ubah('email')} />
        <KolomSandi id="sandi" required minLength={8} autoComplete="off" bantuan="Minimal 8 karakter" />

        <div className="space-y-3 border-t pt-5">
          <div className="flex gap-3 rounded-2xl border p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-utama-muda text-utama"><MapPin size={20} aria-hidden="true" /></span>
            <div className="flex-1">
              <Saklar judul="Izin akses lokasi (GPS)" keterangan="Untuk peta dan mencari fasilitas kesehatan terdekat." nilai={lokasiNyala} onUbah={ubahLokasi} />
              <p className="text-sm font-semibold text-utama" aria-live="polite">
                {status === 'mencari' && 'Menunggu izin browser'}
                {status === 'aktif' && `Aktif, akurasi sekitar ${akurasi} m`}
              </p>
              {pengaturan.izinLokasi && status === 'ditolak' && <p className="text-sm text-darurat">Browser menolak. Ubah izin lewat ikon di samping alamat situs.</p>}
            </div>
          </div>

          <div className="flex gap-3 rounded-2xl border p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-utama-muda text-utama"><BellRing size={20} aria-hidden="true" /></span>
            <div className="flex-1">
              <Saklar
                judul="Izin notifikasi"
                keterangan="Dipakai nanti saat ada orang butuh bantuan dalam radius 500 m sampai 1 km."
                nilai={izinNotif === 'granted'}
                onUbah={ubahNotifikasi}
                disabled={!bisaNotifikasi}
              />
              {izinNotif === 'denied' && <p className="text-sm text-darurat">Browser menolak. Ubah izin lewat ikon di samping alamat situs.</p>}
              {!bisaNotifikasi && <p className="text-sm text-darurat">Browser ini tidak mendukung notifikasi.</p>}
            </div>
          </div>

          <Catatan warna="kuning" ikon={Info} judul="Catatan izin browser">
            Jika muncul popup di browser, tekan <b>&quot;Izinkan&quot; (Allow)</b>.
          </Catatan>
        </div>

        <Tombol type="submit" className="w-full">Daftar</Tombol>
      </form>

      <p className="text-center text-sm text-redup">
        Baca dulu <Link to="/privasi" className="font-semibold text-utama underline">data apa saja yang dipakai CareLink</Link>.
      </p>
      <p className="text-center text-redup">
        Sudah punya akun? <Link to="/login" className="inline-flex min-h-11 items-center font-semibold text-utama underline">Masuk</Link>
      </p>
    </HalamanDetail>
  )
}
