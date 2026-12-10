import { useEffect, useRef } from 'react'
import L from 'leaflet'
import { LocateFixed } from 'lucide-react'

/**
 * Peta Leaflet.
 *
 * Props:
 *  - pusat     : { lat, lng } posisi pengguna
 *  - labelPusat: teks di bawah titik pengguna, atau null tanpa label
 *  - radius    : radius radar dalam meter, atau null tanpa lingkaran
 *  - penanda   : [{ id, lat, lng, label, jenis, tampilLabel }]; jenis = kunci IKON
 *  - rute      : array [lat, lng] untuk digambar sebagai garis putus-putus
 *  - terpilih  : id penanda yang sedang dipilih
 *  - onPilih   : dipanggil saat penanda diklik (menerima objek penanda)
 *  - muat      : 'radius' | 'penanda', area yang harus terlihat saat peta dibuka
 *  - children  : lapisan informasi di atas peta
 *
 * Sejak 2026 tile raster CARTO wajib API key gratis (carto.com/basemaps/apikey).
 * Tanpa key, tile hanya berisi tulisan "API KEY REQUIRED", jadi kita pakai
 * tile OpenStreetMap standar sebagai cadangan.
 */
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

const HIJAU = '#005c55'

const svg = (isi) =>
  `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${isi}</svg>`
const IKON = {
  saya: svg('<circle cx="12" cy="12" r="4" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>'),
  rs: svg('<path d="M12 5v14M5 12h14" stroke-width="3.5"/>'),
  puskesmas: svg('<path d="M3 11 12 4l9 7M5 10v10h14V10M12 12v5M9.5 14.5h5"/>'),
  klinik: svg('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8.5v7M8.5 12h7"/>'),
  penolong: svg('<circle cx="12" cy="7" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/>'),
  korban: svg('<circle cx="12" cy="12" r="4" fill="currentColor"/>'),
}

// Nama faskes berasal dari OpenStreetMap: pasang sebagai teks, bukan HTML (cegah XSS)
const teks = (isi) => Object.assign(document.createElement('span'), { textContent: isi })

const buatIkon = (jenis, terpilih = false) =>
  L.divIcon({
    className: '',
    iconSize: [36, 36],
    html: `<div class="penanda-peta penanda-peta--${jenis} ${terpilih ? 'penanda-peta--terpilih' : ''}" style="width:36px;height:36px">${IKON[jenis]}</div>`,
  })

export default function MapRadar({
  pusat,
  labelPusat = 'Lokasi Anda',
  radius = null,
  penanda = [],
  rute = null,
  terpilih = null,
  onPilih,
  muat = 'radius',
  className = 'h-[clamp(220px,50dvh,358px)]',
  children,
}) {
  const elRef = useRef(null)
  const mapRef = useRef(null)
  const layerRef = useRef(null)

  // 1. Buat peta sekali saja
  useEffect(() => {
    // zoomAnimation mati: animasi yang belum selesai saat pindah halaman membuat Leaflet error
    const map = L.map(elRef.current, { zoomControl: false, attributionControl: false, zoomAnimation: false }).setView([pusat.lat, pusat.lng], 14)
    L.control.zoom({ position: 'bottomright', zoomInTitle: 'Perbesar peta', zoomOutTitle: 'Perkecil peta' }).addTo(map)
    L.control.attribution({ position: 'bottomleft', prefix: false }).addTo(map)
    L.tileLayer(TILE.url, { attribution: TILE.atribusi, subdomains: TILE.subdomains, maxZoom: TILE.maxZoom }).addTo(map)
    layerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map
    return () => map.remove()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 2. Gambar ulang radar, penanda, dan rute setiap data berubah
  useEffect(() => {
    const layer = layerRef.current
    layer.clearLayers()

    if (radius) {
      L.circle([pusat.lat, pusat.lng], {
        radius, color: HIJAU, weight: 2, dashArray: '6 6', fillColor: HIJAU, fillOpacity: 0.08, interactive: false,
      }).addTo(layer)
    }
    if (rute?.length) {
      L.polyline(rute, { color: HIJAU, weight: 4, dashArray: '8 8', interactive: false }).addTo(layer)
    }

    const saya = L.marker([pusat.lat, pusat.lng], { icon: buatIkon('saya'), interactive: false, keyboard: false, zIndexOffset: 500 }).addTo(layer)
    if (labelPusat) saya.bindTooltip(teks(labelPusat), { permanent: true, direction: 'bottom', offset: [0, 18], className: 'label-peta' })

    penanda.forEach((p) => {
      const bisaDipilih = Boolean(onPilih)
      const m = L.marker([p.lat, p.lng], {
        icon: buatIkon(p.jenis, p.id === terpilih),
        title: p.label,
        interactive: bisaDipilih,
        keyboard: bisaDipilih,
      }).addTo(layer)
      if (p.tampilLabel) m.bindTooltip(teks(p.label), { permanent: true, direction: 'top', offset: [0, -18], className: 'label-peta' })
      if (bisaDipilih) {
        m.on('click', () => onPilih(p))
        // Leaflet membuat penanda bisa difokus, tetapi Enter tidak memicu klik
        m.on('keydown', ({ originalEvent }) => originalEvent.key === 'Enter' && onPilih(p))
      }
    })
  }, [pusat, labelPusat, radius, penanda, rute, terpilih, onPilih])

  // 3. Atur area yang terlihat supaya penanda / radar tidak berada di luar layar
  const aturTampilan = () => {
    const map = mapRef.current
    const titik = L.latLng(pusat.lat, pusat.lng)
    if (muat === 'penanda' && penanda.length) {
      map.fitBounds(L.latLngBounds([titik, ...penanda.map((p) => [p.lat, p.lng])]), {
        // Beri ruang untuk label di atas peta, label titik pengguna, dan tombol zoom
        paddingTopLeft: [48, children ? 92 : 32],
        paddingBottomRight: [64, 54],
        maxZoom: 17,
      })
    } else {
      map.fitBounds(titik.toBounds((radius ?? 1000) * 2), { padding: [8, 8] })
    }
  }
  useEffect(aturTampilan, [pusat, radius, penanda, muat])

  // `isolate` mengurung z-index Leaflet (400 sampai 1000) agar peta tidak menimpa navigasi bawah
  return (
    <div className={`relative isolate overflow-hidden rounded-2xl border ${className}`}>
      <div ref={elRef} role="region" aria-label="Peta" />
      {children && <div className="pointer-events-none absolute inset-x-3 top-3 z-[1000] flex flex-wrap gap-2 *:pointer-events-auto">{children}</div>}
      <button
        type="button"
        aria-label="Kembali ke lokasi saya"
        onClick={aturTampilan}
        className="absolute right-3 bottom-[112px] z-[1000] grid size-[46px] place-items-center rounded-xl border bg-white text-utama hover:bg-latar"
      >
        <LocateFixed size={20} aria-hidden="true" />
      </button>
    </div>
  )
}

/** Label kecil di atas peta. */
export function LabelPeta({ children }) {
  return <p className="rounded-full border bg-white px-3 py-1.5 text-sm font-semibold">{children}</p>
}

/**
 * Ambil rute jalan dari OSRM (gratis). Mengembalikan { koordinat, km, menit }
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
      km: route.distance / 1000,
      menit: Math.max(1, Math.round(route.duration / 60)),
    }
  } catch {
    return null
  }
}

/** Link navigasi Google Maps (tanpa API key) */
export function linkGoogleMaps(lat, lng) {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
}
