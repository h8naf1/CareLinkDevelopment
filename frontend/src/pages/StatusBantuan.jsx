import { useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { BriefcaseMedical, HeartPulse, Info, RadioTower } from 'lucide-react'
import { HalamanDetail } from '../components/Layout.jsx'
import MapRadar, { LabelPeta } from '../components/MapRadar.jsx'
import Tahapan from '../components/Tahapan.jsx'
import { Catatan, Dialog, LabelSimulasi, Tombol, Tombol119 } from '../components/ui.jsx'
import { cariKondisi } from '../services/fallbackData'
import { formatJam, formatJarak, geser, jarakKm, menitJalan } from '../services/geo'
import { useLokasi } from '../services/lokasi.jsx'
import { batalkanPermintaan, selesaikanPermintaan, ubahPermintaan, useSimulasi } from '../services/simulasi'

const PENOLONG = 'Andi (contoh)'
const ALASAN = ['sudah membaik', 'sudah ditolong orang sekitar', 'salah tekan']

/** Desain 06 (menunggu respons) dan 07 (penolong menuju lokasi). */
export default function StatusBantuan() {
  const { permintaan, pengaturan } = useSimulasi()
  const { pusat, akurasi } = useLokasi(true)
  const [dialog, setDialog] = useState(false)

  const menuju = permintaan?.status === 'menuju'
  const posisiPenolong = useMemo(() => geser(pusat, -150, -200), [pusat])
  const km = jarakKm(pusat, posisiPenolong)
  const penanda = useMemo(
    () => (menuju ? [{ id: 'penolong', ...posisiPenolong, label: PENOLONG, jenis: 'penolong', tampilLabel: true }] : []),
    [menuju, posisiPenolong],
  )
  const rute = useMemo(() => (menuju ? [[posisiPenolong.lat, posisiPenolong.lng], [pusat.lat, pusat.lng]] : null), [menuju, posisiPenolong, pusat])

  if (permintaan?.status === 'selesai') return <Navigate to="/darurat/selesai" replace />
  if (permintaan?.status === 'dibatalkan') return <Navigate to="/riwayat" replace />
  if (!permintaan) return <Navigate to="/" replace />

  const kondisi = cariKondisi(permintaan.kondisi)

  return (
    <HalamanDetail
      judul={menuju ? 'Penolong menuju lokasi' : 'Mencari penolong terdekat'}
      aksi={
        <div className="space-y-3">
          {menuju && <Tombol className="w-full" onClick={selesaikanPermintaan}>Saya sudah aman</Tombol>}
          <div className="grid grid-cols-2 gap-3">
            <Tombol119 ukuran="sedang" />
            <Tombol gaya="garis" ukuran="sedang" onClick={() => setDialog(true)}>Batalkan</Tombol>
          </div>
        </div>
      }
    >
      <LabelSimulasi lanjut="Lanjutkan simulasi: ada penolong" onLanjut={menuju ? undefined : () => ubahPermintaan({ status: 'menuju', penolong: PENOLONG, direspons: Date.now() })}>
        {menuju ? 'Andi adalah penolong contoh. Tidak ada orang yang sedang menuju lokasimu.' : 'Permintaan ini tidak terkirim ke siapa pun.'} Darurat sungguhan? Telepon 119.
      </LabelSimulasi>

      <MapRadar pusat={pusat} radius={menuju ? null : pengaturan.radius} penanda={penanda} rute={rute} muat={menuju ? 'penanda' : 'radius'} labelPusat="Lokasi kamu" className="h-[clamp(220px,40dvh,280px)]">
        {akurasi && <LabelPeta>GPS akurat ±{akurasi} m</LabelPeta>}
      </MapRadar>

      <Tahapan
        tahap={[
          { judul: 'Permintaan dikirim', isi: `${formatJam(permintaan.dibuat)} • ${kondisi.ringkas}`, status: 'selesai' },
          { judul: 'Penolong menuju lokasi', isi: menuju ? `${PENOLONG} • ${formatJarak(km)} • jalan kaki ${menitJalan(km)} menit` : 'Menunggu ada yang merespons', status: 'aktif' },
          { judul: 'Selesai', isi: 'Tandai saat kamu sudah aman', status: 'nanti' },
        ]}
      />

      {!menuju && (
        <Catatan warna="kuning" ikon={RadioTower} judul="Sinyal siaga">
          Di tahap ini, penolong dalam radius {formatJarak(pengaturan.radius / 1000)} akan menerima notifikasi darurat.
        </Catatan>
      )}

      <div className="flex items-center gap-3 rounded-2xl border p-4">
        <BriefcaseMedical size={24} aria-hidden="true" className="shrink-0 text-darurat" />
        <div className="flex-1">
          <p className="text-sm text-redup">Kondisi dilaporkan</p>
          <p className="font-semibold">{kondisi.ringkas}</p>
          {permintaan.catatan && <p className="text-sm break-words text-redup">{permintaan.catatan}</p>}
        </div>
        <Tombol gaya="garis" ukuran="kecil" to="/darurat">Perbarui</Tombol>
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
            <Tombol key={a} gaya="garis" ukuran="sedang" className="w-full" onClick={() => batalkanPermintaan(a)}>{a[0].toUpperCase() + a.slice(1)}</Tombol>
          ))}
          <Tombol ukuran="sedang" className="w-full" onClick={() => setDialog(false)}>Tetap minta bantuan</Tombol>
        </div>
      </Dialog>
    </HalamanDetail>
  )
}
