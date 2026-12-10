import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight, House, Plus, SquarePlus } from 'lucide-react'
import MapRadar, { LabelPeta } from '../components/MapRadar.jsx'
import { Pilihan } from '../components/ui.jsx'
import { catatanSumber, useFaskes } from '../services/faskes'
import { formatJarak } from '../services/geo'
import { useLokasi } from '../services/lokasi.jsx'

const FILTER = [['semua', 'Semua'], ['rs', 'RS/IGD'], ['puskesmas', 'Puskesmas'], ['klinik', 'Klinik']]
const IKON = { rs: Plus, puskesmas: House, klinik: SquarePlus }

/** Desain 15: fasilitas kesehatan terdekat. */
export default function Peta() {
  const navigate = useNavigate()
  const { pusat, status } = useLokasi(true)
  const { memuat, daftar, sumber } = useFaskes(pusat)
  const [filter, setFilter] = useState('semua')

  const tampil = useMemo(() => daftar.filter((f) => filter === 'semua' || f.jenis.id === filter), [daftar, filter])
  const penanda = useMemo(() => tampil.map((f) => ({ id: f.id, lat: f.lat, lng: f.lng, label: f.nama, jenis: f.jenis.id })), [tampil])
  const buka = useCallback((p) => navigate(`/faskes/${p.id}`), [navigate])

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Fasilitas kesehatan terdekat</h1>
      <Pilihan label="Jenis fasilitas" opsi={FILTER} nilai={filter} onUbah={setFilter} />

      <MapRadar pusat={pusat} penanda={penanda} onPilih={buka} muat="penanda" labelPusat={null} className="h-[clamp(220px,40dvh,300px)]">
        <LabelPeta>{memuat ? 'Mencari fasilitas' : `${tampil.length} fasilitas`}</LabelPeta>
      </MapRadar>

      {status === 'ditolak' && (
        <p className="text-sm text-redup">Lokasi mati, jadi jarak dihitung dari Kampus Terpadu UII.</p>
      )}

      {memuat && (
        <ul aria-label="Memuat daftar fasilitas" className="divide-y border-y motion-safe:animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <li key={i} className="flex items-center gap-3 py-4">
              <span className="size-10 rounded-xl bg-slate-100" />
              <span className="h-5 w-2/3 rounded bg-slate-100" />
            </li>
          ))}
        </ul>
      )}

      {!memuat && tampil.length === 0 && (
        <p className="rounded-xl bg-latar p-6 text-center text-redup">
          Tidak ada {FILTER.find(([id]) => id === filter)[1]} di daftar sekitar sini. Pilih &quot;Semua&quot; untuk melihat fasilitas lain.
        </p>
      )}

      {!memuat && tampil.length > 0 && (
        <>
          <ul className="divide-y border-y">
            {tampil.map((f) => {
              const Ikon = IKON[f.jenis.id]
              const rs = f.jenis.id === 'rs'
              return (
                <li key={f.id}>
                  <Link to={`/faskes/${f.id}`} className="flex items-center gap-3 py-4 hover:bg-latar">
                    <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${rs ? 'bg-darurat-muda text-darurat' : 'bg-utama-muda text-utama'}`}>
                      <Ikon size={20} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{f.nama}</span>
                      <span className="block truncate text-sm text-redup">{f.alamat ?? f.jenis.label}</span>
                    </span>
                    <span className={`shrink-0 font-semibold ${rs ? 'text-darurat' : 'text-utama'}`}>{formatJarak(f.km)}</span>
                    <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-redup" />
                  </Link>
                </li>
              )
            })}
          </ul>
          <p className="text-sm text-redup">{catatanSumber(sumber)}</p>
        </>
      )}
    </div>
  )
}
