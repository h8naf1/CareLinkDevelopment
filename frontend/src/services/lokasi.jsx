import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { LOKASI_DEFAULT } from './fallbackData'
import { useSimulasi } from './simulasi'

/**
 * Satu sumber lokasi untuk semua halaman, supaya browser tidak meminta izin berulang kali.
 * status: 'belum' | 'mencari' | 'aktif' | 'ditolak'
 * Selama status bukan 'aktif', pusat = LOKASI_DEFAULT (Kampus UII).
 */
const LokasiContext = createContext(null)

export function LokasiProvider({ children }) {
  const { pengaturan } = useSimulasi()
  const [posisi, setPosisi] = useState(null)
  const [status, setStatus] = useState('belum')
  const diizinkan = pengaturan.izinLokasi

  const minta = useCallback(() => {
    if (!navigator.geolocation) {
      setStatus('ditolak')
      return
    }
    setStatus('mencari')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPosisi({ lat: coords.latitude, lng: coords.longitude, akurasi: Math.round(coords.accuracy) })
        setStatus('aktif')
      },
      () => setStatus('ditolak'),
      { enableHighAccuracy: true, timeout: 8000 },
    )
  }, [])

  const nilai = useMemo(() => {
    const aktif = diizinkan && status === 'aktif' && posisi
    return {
      pusat: aktif ? { lat: posisi.lat, lng: posisi.lng } : LOKASI_DEFAULT,
      akurasi: aktif ? posisi.akurasi : null,
      status: diizinkan ? status : 'ditolak',
      diizinkan,
      minta,
    }
  }, [diizinkan, posisi, status, minta])

  return <LokasiContext.Provider value={nilai}>{children}</LokasiContext.Provider>
}

/** otomatis = true: minta izin lokasi saat halaman dibuka (sekali per kunjungan). */
export function useLokasi(otomatis = false) {
  const lokasi = useContext(LokasiContext)
  const { status, diizinkan, minta } = lokasi
  useEffect(() => {
    if (otomatis && diizinkan && status === 'belum') minta()
  }, [otomatis, diizinkan, status, minta])
  return lokasi
}
