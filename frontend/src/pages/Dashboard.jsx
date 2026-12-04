import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { AlertTriangle, Navigation } from 'lucide-react'
import MapRadar, { ambilRuteOsrm, linkGoogleMaps } from '../components/MapRadar.jsx'
import { assistant, cekCoreService } from '../services/api'
import { FASKES_CADANGAN, LOKASI_DEFAULT } from '../services/fallbackData'

/**
 * Dashboard / Peta (kerangka KB-04 & KB-05):
 * - posisi pengguna + radar radius 1 km
 * - faskes terdekat dari ai-faskes-service (fallback data lokal bila service mati)
 * - klik faskes -> garis rute OSRM + link Google Maps
 */
export default function Dashboard() {
  const [pusat, setPusat] = useState(LOKASI_DEFAULT)
  const [faskes, setFaskes] = useState([])
  const [terpilih, setTerpilih] = useState(null)
  const [rute, setRute] = useState(null)
  const [coreHidup, setCoreHidup] = useState(true)

  // 1. Minta izin lokasi browser
  useEffect(() => {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      (pos) => setPusat({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => toast.info('Izin lokasi ditolak. Peta memakai lokasi default (Kampus UII).'),
      { enableHighAccuracy: true, timeout: 8000 },
    )
  }, [])

  // 2. Cek apakah core-service hidup (untuk banner fallback)
  useEffect(() => {
    cekCoreService().then((hasil) => setCoreHidup(Boolean(hasil)))
  }, [])

  // 3. Ambil faskes terdekat setiap posisi berubah
  useEffect(() => {
    assistant
      .faskes(pusat.lat, pusat.lng)
      .then(({ data }) => setFaskes(data.data))
      .catch(() => setFaskes(FASKES_CADANGAN))
  }, [pusat])

  const penanda = useMemo(
    () =>
      faskes.map((f, i) => ({
        id: i,
        lat: f.latitude,
        lng: f.longitude,
        label: f.nama,
        data: f,
      })),
    [faskes],
  )

  const pilihFaskes = useCallback(
    async (p) => {
      setTerpilih(p)
      setRute(null)
      const hasil = await ambilRuteOsrm(pusat, p)
      if (hasil) {
        setRute(hasil.koordinat)
        setTerpilih({ ...p, jarakKm: hasil.jarakKm, durasiMenit: hasil.durasiMenit })
      } else {
        toast.warning('Rute OSRM tidak tersedia. Gunakan tombol Google Maps.')
      }
    },
    [pusat],
  )

  return (
    <div className="space-y-4">
      {!coreHidup && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm">
          <AlertTriangle className="shrink-0 text-amber-600" size={18} />
          <p>
            Layanan utama sedang tidak tersedia. Anda tetap bisa membuka{' '}
            <Link to="/panduan-119" className="font-semibold text-red-600 underline">
              Panduan Darurat & 119
            </Link>
            .
          </p>
        </div>
      )}

      <div className="h-[55vh] overflow-hidden rounded-xl shadow">
        <MapRadar pusat={pusat} radius={1000} penanda={penanda} rute={rute} onPilih={pilihFaskes} />
      </div>

      {terpilih && (
        <div className="rounded-xl bg-white p-4 shadow">
          <p className="font-semibold">{terpilih.label}</p>
          {terpilih.jarakKm && (
            <p className="text-sm text-slate-500">
              {terpilih.jarakKm} km &middot; sekitar {terpilih.durasiMenit} menit berkendara
            </p>
          )}
          <a
            href={linkGoogleMaps(terpilih.lat, terpilih.lng)}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-blue-600"
          >
            <Navigation size={16} /> Buka di Google Maps
          </a>
        </div>
      )}

      <p className="text-center text-xs text-slate-400">Klik titik hijau untuk melihat rute ke faskes.</p>
    </div>
  )
}
