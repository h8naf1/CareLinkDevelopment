import { useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { toast } from 'sonner'
import { BriefcaseMedical, HeartPulse, Info, RadioTower } from 'lucide-react'
import { HalamanDetail } from '../components/Layout.jsx'
import MapRadar, { LabelPeta } from '../components/MapRadar.jsx'
import Tahapan from '../components/Tahapan.jsx'
import { Catatan, Dialog, Tombol, Tombol119 } from '../components/ui.jsx'
import { pesanError } from '../services/api'
import { cariKondisi } from '../services/fallbackData'
import { formatJam, formatJarak, jarakKm, menitJalan } from '../services/geo'
import { batalkanPermintaan, selesaikanPermintaan, useSesi } from '../services/sesi'

const ALASAN = ['sudah membaik', 'sudah ditolong orang sekitar', 'salah tekan']

/**
 * Desain 06 (menunggu respons) dan 07 (penolong menuju lokasi).
 * Nama & posisi penolong diperbarui lewat Reverb (channel permintaan.{id}).
 */
export default function StatusBantuan() {
  const { siap, permintaan, pengaturan } = useSesi()
  const [dialog, setDialog] = useState(false)
  const [memproses, setMemproses] = useState(false)

  // Titik yang dikirim saat SOS, bukan GPS terbaru: itu yang dilihat penolong
  const lat = permintaan?.lat
  const lng = permintaan?.lng
  const pusat = useMemo(() => ({ lat, lng }), [lat, lng])
  const menuju = permintaan?.status === 'menuju'
  const posisiPenolong = menuju ? permintaan.posisiPenolong : null
  const namaPenolong = permintaan?.penolong
  const km = posisiPenolong ? jarakKm(pusat, posisiPenolong) : null
  const penanda = useMemo(
    () => (posisiPenolong ? [{ id: 'penolong', ...posisiPenolong, label: namaPenolong, jenis: 'penolong', tampilLabel: true }] : []),
    [posisiPenolong, namaPenolong],
  )
  const rute = useMemo(() => (posisiPenolong ? [[posisiPenolong.lat, posisiPenolong.lng], [pusat.lat, pusat.lng]] : null), [posisiPenolong, pusat])

  if (permintaan?.status === 'selesai') return <Navigate to="/darurat/selesai" replace />
  if (permintaan?.status === 'dibatalkan') return <Navigate to="/riwayat" replace />
  if (!permintaan) return siap ? <Navigate to="/" replace /> : <p className="p-6 text-center text-redup">Memuat status bantuan</p>

  const kondisi = cariKondisi(permintaan.kondisi)
  const tiba = permintaan.statusPenolong === 'tiba'

  async function jalankan(aksi) {
    setMemproses(true)
    try {
      await aksi()
    } catch (error) {
      toast.error(pesanError(error))
    } finally {
      setMemproses(false)
    }
  }

  let infoPenolong = 'Menunggu ada yang merespons'
  if (menuju) {
    infoPenolong = tiba
      ? `${permintaan.penolong} sudah tiba`
      : [permintaan.penolong, km != null && formatJarak(km), km != null && `jalan kaki ${menitJalan(km)} menit`].filter(Boolean).join(' • ')
  }

  return (
    <HalamanDetail
      judul={menuju ? (tiba ? 'Penolong sudah tiba' : 'Penolong menuju lokasi') : 'Mencari penolong terdekat'}
      aksi={
        <div className="space-y-3">
          {menuju && <Tombol className="w-full" disabled={memproses} onClick={() => jalankan(selesaikanPermintaan)}>Saya sudah aman</Tombol>}
          <div className="grid grid-cols-2 gap-3">
            <Tombol119 ukuran="sedang" />
            <Tombol gaya="garis" ukuran="sedang" onClick={() => setDialog(true)}>Batalkan</Tombol>
          </div>
        </div>
      }
    >
      <MapRadar pusat={pusat} radius={menuju ? null : pengaturan.radius} penanda={penanda} rute={rute} muat={menuju ? 'penanda' : 'radius'} labelPusat="Lokasi kamu" className="h-[clamp(220px,40dvh,280px)]">
        {menuju && !posisiPenolong && <LabelPeta>Menunggu posisi penolong</LabelPeta>}
      </MapRadar>

      <Tahapan
        tahap={[
          { judul: 'Permintaan dikirim', isi: `${formatJam(permintaan.dibuat)} • ${kondisi.ringkas}`, status: 'selesai' },
          { judul: 'Penolong menuju lokasi', isi: infoPenolong, status: 'aktif' },
          { judul: 'Selesai', isi: 'Tandai saat kamu sudah aman', status: 'nanti' },
        ]}
      />

      {!menuju && (
        <Catatan warna="kuning" ikon={RadioTower} judul="Sinyal siaga">
          Pengguna CareLink di sekitarmu yang sedang membuka aplikasi menerima notifikasi darurat. Tetap telepon 119 untuk kondisi berat.
        </Catatan>
      )}

      <div className="flex items-center gap-3 rounded-2xl border p-4">
        <BriefcaseMedical size={24} aria-hidden="true" className="shrink-0 text-darurat" />
        <div className="flex-1">
          <p className="text-sm text-redup">Kondisi dilaporkan</p>
          <p className="font-semibold">{kondisi.ringkas}</p>
          {permintaan.catatan && <p className="text-sm break-words text-redup">{permintaan.catatan}</p>}
        </div>
      </div>

      <Catatan ikon={HeartPulse} judul="Instruksi sambil menunggu">
        <p className="text-base text-tinta">{kondisi.instruksi}</p>
        <Link to={kondisi.panduan ? `/panduan/${kondisi.panduan}` : '/panduan-119'} className="mt-1 inline-flex min-h-11 items-center font-semibold underline">Buka panduan lengkap</Link>
      </Catatan>

      <p className="flex gap-2 text-sm text-darurat-tua">
        <Info size={18} aria-hidden="true" className="shrink-0" /> {kondisi.bahaya}
      </p>

      <Dialog buka={dialog} onTutup={() => setDialog(false)} judul="Batalkan permintaan?">
        <p className="mt-2 text-redup">Pilih alasannya.</p>
        <div className="mt-4 space-y-2">
          {ALASAN.map((a) => (
            <Tombol key={a} gaya="garis" ukuran="sedang" className="w-full" disabled={memproses} onClick={() => jalankan(() => batalkanPermintaan(a))}>{a[0].toUpperCase() + a.slice(1)}</Tombol>
          ))}
          <Tombol ukuran="sedang" className="w-full" onClick={() => setDialog(false)}>Tetap minta bantuan</Tombol>
        </div>
      </Dialog>
    </HalamanDetail>
  )
}
