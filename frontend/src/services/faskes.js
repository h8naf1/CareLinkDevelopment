import { useEffect, useState } from 'react'
import { assistant } from './api'
import { FASKES_CADANGAN } from './fallbackData'
import { jarakKm } from './geo'

/** Kategori tampilan. Backend hanya membedakan rumah sakit dan klinik/puskesmas. */
export function jenisFaskes({ jenis, nama }) {
  if (jenis === 'rumah_sakit') return { id: 'rs', label: 'Rumah sakit' }
  if (/puskesmas/i.test(nama)) return { id: 'puskesmas', label: 'Puskesmas' }
  return { id: 'klinik', label: 'Klinik' }
}

const rapikan = (daftar, pusat) =>
  daftar
    .map((f) => ({
      id: `${f.latitude.toFixed(5)},${f.longitude.toFixed(5)}`,
      nama: f.nama,
      alamat: f.alamat ?? null,
      lat: f.latitude,
      lng: f.longitude,
      jenis: jenisFaskes(f),
      km: jarakKm(pusat, { lat: f.latitude, lng: f.longitude }),
    }))
    .sort((a, b) => a.km - b.km)

// Cache per titik: Beranda, daftar, dan detail berbagi satu permintaan.
// Data cadangan hanya disimpan sebentar supaya Overpass dicoba lagi.
const cache = new Map()
const UMUR_CADANGAN = 60_000

function ambil(kunci, pusat) {
  const ada = cache.get(kunci)
  if (ada && Date.now() < ada.sampai) return ada.janji

  const isi = { sampai: Infinity }
  isi.janji = assistant
    .faskes(pusat.lat, pusat.lng)
    .then(({ data }) => {
      // Daftar kosong diperlakukan seperti gagal supaya peta tidak kosong
      if (!data.data?.length) throw new Error('Daftar faskes kosong')
      return data
    })
    .then((data) => ({ daftar: rapikan(data.data, pusat), sumber: data.sumber === 'overpass' ? 'overpass' : 'cadangan' }))
    .catch(() => ({ daftar: rapikan(FASKES_CADANGAN, pusat), sumber: 'cadangan' }))
    .then((hasil) => {
      if (hasil.sumber === 'cadangan') isi.sampai = Date.now() + UMUR_CADANGAN
      return hasil
    })
  cache.set(kunci, isi)
  return isi.janji
}

/** sumber: 'overpass' (OpenStreetMap) | 'cadangan' (data statis) */
export function useFaskes(pusat) {
  const kunci = `${pusat.lat.toFixed(3)},${pusat.lng.toFixed(3)}`
  const [hasil, setHasil] = useState(null)

  useEffect(() => {
    let batal = false
    setHasil(null)
    ambil(kunci, pusat).then((h) => !batal && setHasil(h))
    return () => {
      batal = true
    }
    // pusat selalu berubah bersama kunci
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kunci])

  return { memuat: hasil === null, daftar: hasil?.daftar ?? [], sumber: hasil?.sumber ?? null }
}

export const catatanSumber = (sumber) =>
  sumber === 'overpass'
    ? 'Data fasilitas dari OpenStreetMap bisa kurang akurat.'
    : 'Memakai data cadangan. Lokasi bisa kurang akurat.'
