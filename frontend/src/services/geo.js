/** Perhitungan jarak & format angka untuk peta. */

export function jarakKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

/** 0.45 -> "450 m", 3.03 -> "3,0 km" */
export function formatJarak(km) {
  if (km < 1) return `${Math.round((km * 1000) / 10) * 10} m`
  return `${km.toFixed(1).replace('.', ',')} km`
}

/** Perkiraan jalan kaki 80 meter per menit. */
export const menitJalan = (km) => Math.max(1, Math.round((km * 1000) / 80))

/** Titik sejauh (utara, timur) meter dari titik asal. */
export const geser = ({ lat, lng }, utara, timur) => ({
  lat: lat + utara / 111320,
  lng: lng + timur / (111320 * Math.cos((lat * Math.PI) / 180)),
})

export const formatJam = (waktu) =>
  new Date(waktu).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':')

export const formatTanggal = (waktu) =>
  new Date(waktu).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
