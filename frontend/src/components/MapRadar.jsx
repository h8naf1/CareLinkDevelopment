import { useEffect, useRef } from 'react'
import L from 'leaflet'

/**
 * Peta Leaflet dengan tile CartoDB Voyager (gratis, tanpa API key).
 *
 * Props:
 *  - pusat     : { lat, lng } posisi pengguna
 *  - radius    : radius radar dalam meter (500 - 1000 untuk KB-04)
 *  - penanda   : [{ id, lat, lng, label, warna }] titik faskes / darurat
 *  - rute      : array [lat, lng] hasil OSRM untuk digambar sebagai garis
 *  - onPilih   : dipanggil saat penanda diklik (menerima objek penanda)
 */
// Sejak 2026 tile raster CARTO wajib API key gratis (carto.com/basemaps/apikey).
// Tanpa key, tile hanya berisi tulisan "API KEY REQUIRED", jadi kita pakai
// tile OpenStreetMap standar sebagai cadangan.
const CARTO_KEY = import.meta.env.VITE_CARTO_API_KEY
const OSM_ATRIBUSI = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
const TILE = CARTO_KEY
  ? {
      url: `https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=${CARTO_KEY}`,
      atribusi: `${OSM_ATRIBUSI} &copy; <a href="https://carto.com/attributions">CARTO</a>`,
      subdomains: 'abcd',
      maxZoom: 20,
    }
  : {
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      atribusi: OSM_ATRIBUSI,
      subdomains: 'abc',
      maxZoom: 19,
    }

export default function MapRadar({ pusat, radius = 1000, penanda = [], rute = null, onPilih }) {
  const elRef = useRef(null)
  const mapRef = useRef(null)
  const layerRef = useRef(null)

  // 1. Buat peta sekali saja
  useEffect(() => {
    const map = L.map(elRef.current, { zoomControl: true }).setView([pusat.lat, pusat.lng], 15)
    L.tileLayer(TILE.url, { attribution: TILE.atribusi, subdomains: TILE.subdomains, maxZoom: TILE.maxZoom }).addTo(map)
    layerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map
    return () => map.remove()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 2. Gambar ulang lingkaran radar, penanda, dan rute setiap data berubah
  useEffect(() => {
    const layer = layerRef.current
    if (!layer) return
    layer.clearLayers()

    L.circle([pusat.lat, pusat.lng], {
      radius,
      color: '#dc2626',
      fillColor: '#fca5a5',
      fillOpacity: 0.15,
      weight: 1.5,
    }).addTo(layer)

    L.circleMarker([pusat.lat, pusat.lng], {
      radius: 8,
      color: '#ffffff',
      weight: 3,
      fillColor: '#2563eb',
      fillOpacity: 1,
    })
      .bindTooltip('Posisi Anda')
      .addTo(layer)

    penanda.forEach((p) => {
      L.circleMarker([p.lat, p.lng], {
        radius: 7,
        color: '#ffffff',
        weight: 2,
        fillColor: p.warna || '#16a34a',
        fillOpacity: 1,
      })
        .bindTooltip(p.label)
        .on('click', () => onPilih?.(p))
        .addTo(layer)
    })

    if (rute?.length) {
      L.polyline(rute, { color: '#2563eb', weight: 5, opacity: 0.8 }).addTo(layer)
    }

    mapRef.current?.panTo([pusat.lat, pusat.lng])
  }, [pusat, radius, penanda, rute, onPilih])

  return <div ref={elRef} className="h-full w-full" />
}

/**
 * Ambil rute jalan dari OSRM (gratis). Mengembalikan { koordinat, jarakKm, durasiMenit }
 * atau null bila OSRM tidak bisa diakses.
 */
export async function ambilRuteOsrm(dari, ke) {
  const url =
    `https://router.project-osrm.org/route/v1/driving/` +
    `${dari.lng},${dari.lat};${ke.lng},${ke.lat}?overview=full&geometries=geojson`
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) })
    const data = await res.json()
    const route = data.routes?.[0]
    if (!route) return null
    return {
      // GeoJSON memakai [lng, lat], Leaflet butuh [lat, lng]
      koordinat: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
      jarakKm: (route.distance / 1000).toFixed(1),
      durasiMenit: Math.round(route.duration / 60),
    }
  } catch {
    return null
  }
}

/** Link navigasi Google Maps (tanpa API key) */
export function linkGoogleMaps(lat, lng) {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
}
