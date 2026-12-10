import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Info, MapPin, Navigation, Siren } from 'lucide-react'
import { HalamanDetail } from '../components/Layout.jsx'
import MapRadar, { ambilRuteOsrm, linkGoogleMaps } from '../components/MapRadar.jsx'
import { Catatan, Tombol, Tombol119 } from '../components/ui.jsx'
import { catatanSumber, useFaskes } from '../services/faskes'
import { formatJarak } from '../services/geo'
import { useLokasi } from '../services/lokasi.jsx'

/**
 * Desain 16: detail fasilitas kesehatan.
 * Foto, jam layanan, dan nomor WA di desain belum ditampilkan karena
 * ai-faskes-service belum menyediakan datanya. TODO: tambah kolom itu di GET /faskes.
 */
export default function DetailFaskes() {
  const { id } = useParams()
  const { pusat, status } = useLokasi(true)
  const { memuat, daftar, sumber } = useFaskes(pusat)
  const faskes = daftar.find((f) => f.id === id)
  const [rute, setRute] = useState({ status: 'memuat' })

  useEffect(() => {
    if (!faskes) return undefined
    let batal = false
    setRute({ status: 'memuat' })
    ambilRuteOsrm(pusat, faskes).then((r) => !batal && setRute(r ? { status: 'ada', ...r } : { status: 'gagal' }))
    return () => {
      batal = true
    }
  }, [faskes, pusat])

  const penanda = useMemo(
    () => (faskes ? [{ id: faskes.id, lat: faskes.lat, lng: faskes.lng, label: faskes.nama, jenis: faskes.jenis.id }] : []),
    [faskes],
  )

  if (!faskes) {
    return (
      <HalamanDetail judul="Fasilitas kesehatan" kembali="/peta">
        {memuat ? (
          <p role="status" className="py-10 text-center text-redup">Memuat data fasilitas</p>
        ) : (
          <div className="space-y-4 py-10 text-center">
            <p>Fasilitas ini tidak ada di daftar sekitar lokasimu.</p>
            <Tombol to="/peta">Lihat fasilitas terdekat</Tombol>
          </div>
        )}
      </HalamanDetail>
    )
  }

  return (
    <HalamanDetail judul={faskes.nama} kembali="/peta">
      <Catatan warna="kuning" ikon={Info}>{catatanSumber(sumber)}</Catatan>

      <div className="flex items-center gap-3 rounded-xl bg-utama-muda p-4 text-utama">
        <Navigation size={22} aria-hidden="true" className="shrink-0" />
        <p className="flex-1 text-lg font-semibold">
          {formatJarak(faskes.km)} dari {status === 'aktif' ? 'lokasimu' : 'Kampus UII'}
        </p>
        <p className="text-right text-sm" aria-live="polite">
          {rute.status === 'memuat' && 'Menghitung rute'}
          {rute.status === 'gagal' && 'Rute tidak tersedia'}
          {rute.status === 'ada' && (
            <>
              <b className="block text-lg">{rute.menit} mnt</b>
              berkendara {formatJarak(rute.km)}
            </>
          )}
        </p>
      </div>

      <MapRadar pusat={pusat} penanda={penanda} rute={rute.koordinat} muat="penanda" labelPusat={status === 'aktif' ? 'Lokasi Anda' : 'Kampus UII'} className="h-[clamp(220px,36dvh,280px)]" />

      <section className="space-y-3">
        <h2 className="text-xl font-bold">{faskes.nama}</h2>
        <p className="text-redup">{faskes.jenis.label}</p>
        <p className="flex gap-2">
          <MapPin size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-utama" />
          {faskes.alamat ?? 'Alamat belum tercatat di OpenStreetMap.'}
        </p>
        <Tombol href={linkGoogleMaps(faskes.lat, faskes.lng)} target="_blank" rel="noreferrer" className="w-full">
          <Navigation size={20} aria-hidden="true" /> Petunjuk arah di Google Maps
        </Tombol>
      </section>

      <section className="space-y-4 rounded-2xl bg-darurat-muda p-4">
        <h2 className="flex items-center gap-3 text-lg font-semibold text-darurat-tua">
          <Siren size={24} aria-hidden="true" className="shrink-0" /> Kondisi darurat atau pasien tidak sadar?
        </h2>
        <Tombol119 className="w-full" />
      </section>
    </HalamanDetail>
  )
}
