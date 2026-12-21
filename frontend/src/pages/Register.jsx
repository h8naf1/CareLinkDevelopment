import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { BellRing, Info, MapPin } from 'lucide-react'
import { HalamanDetail } from '../components/Layout.jsx'
import { Catatan, Kolom, KolomSandi, Saklar, Tombol, Tombol119 } from '../components/ui.jsx'
import { pesanError } from '../services/api'
import { useLokasi } from '../services/lokasi.jsx'
import { daftar, simpanPengaturan, useSesi } from '../services/sesi'

const bisaNotifikasi = 'Notification' in window

/** Desain 02: Daftar (POST /api/register) & izin browser (KB-01). */
export default function Register() {
  const navigate = useNavigate()
  const { pengaturan } = useSesi()
  const { status, akurasi, minta } = useLokasi()
  const [form, setForm] = useState({ nama: '', email: '', noTelepon: '', sandi: '' })
  const [memuat, setMemuat] = useState(false)
  const [galat, setGalat] = useState('')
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

  async function kirim(e) {
    e.preventDefault()
    setMemuat(true)
    setGalat('')
    try {
      await daftar({ nama: form.nama.trim(), email: form.email.trim(), noTelepon: form.noTelepon.trim(), password: form.sandi })
      // Izin lokasi & pin yang dipilih sebelum akun ada ikut disimpan ke server
      await simpanPengaturan({ izinLokasi: pengaturan.izinLokasi, tampilkanPin: pengaturan.tampilkanPin }).catch(() => {})
      toast.success('Akun berhasil dibuat')
      navigate('/profil/kesehatan')
    } catch (error) {
      setGalat(pesanError(error))
    } finally {
      setMemuat(false)
    }
  }

  return (
    <HalamanDetail judul="Buat akun" kembali="/login" kanan={<Tombol119 ringkas gaya="garisDarurat" ukuran="kecil" />}>
      <p className="text-lg text-redup">Satu akun untuk meminta dan memberi bantuan di sekitarmu.</p>

      <form onSubmit={kirim} className="space-y-5">
        <Kolom label="Nama lengkap" id="nama" required autoComplete="name" value={form.nama} onChange={ubah('nama')} />
        <Kolom label="Email" id="email" type="email" required autoComplete="email" placeholder="nama@email.com" value={form.email} onChange={ubah('email')} />
        <Kolom label="Nomor HP" id="telepon" type="tel" inputMode="tel" required autoComplete="tel" pattern="[0-9+ \-]{8,20}" title="8 sampai 20 angka" placeholder="0812..." bantuan="Dipakai penolong untuk menghubungimu saat darurat" value={form.noTelepon} onChange={ubah('noTelepon')} />
        <KolomSandi id="sandi" required minLength={8} autoComplete="new-password" bantuan="Minimal 8 karakter" value={form.sandi} onChange={ubah('sandi')} />
        {galat && <p role="alert" className="text-darurat">{galat}</p>}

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

        <Tombol type="submit" className="w-full" disabled={memuat}>{memuat ? 'Membuat akun' : 'Daftar'}</Tombol>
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
