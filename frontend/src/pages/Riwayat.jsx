import { useState } from 'react'
import { Lock } from 'lucide-react'
import { Catatan, LabelSimulasi, Tombol } from '../components/ui.jsx'
import { cariKondisi } from '../services/fallbackData'
import { formatJam, formatTanggal } from '../services/geo'
import { useSimulasi } from '../services/simulasi'

const KOSONG = {
  minta: { teks: 'Belum ada permintaan bantuan.', tombol: 'Coba alur minta bantuan', to: '/darurat' },
  bantu: { teks: 'Kamu belum pernah membantu.', tombol: 'Coba alur penolong', to: '/bantu' },
}

/** Desain 17: Riwayat bantuan. */
export default function Riwayat() {
  const { riwayat } = useSimulasi()
  const [peran, setPeran] = useState('minta')
  const daftar = riwayat.filter((r) => r.peran === peran)
  const jumlah = (p) => riwayat.filter((r) => r.peran === p).length

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Riwayat bantuan</h1>
      <LabelSimulasi>Riwayat ini hanya mencatat percobaan di browser ini.</LabelSimulasi>

      <div role="group" aria-label="Jenis riwayat" className="grid grid-cols-2 gap-1 rounded-xl border p-1">
        {[['minta', 'Saya minta'], ['bantu', 'Saya bantu']].map(([id, label]) => (
          <button key={id} type="button" aria-pressed={peran === id} onClick={() => setPeran(id)} className={`min-h-11 rounded-lg font-semibold ${peran === id ? 'bg-utama text-white' : 'text-redup hover:bg-latar'}`}>
            {label} ({jumlah(id)})
          </button>
        ))}
      </div>

      {daftar.length === 0 ? (
        <div className="space-y-4 rounded-xl bg-latar p-6 text-center">
          <p className="text-redup">{KOSONG[peran].teks}</p>
          <Tombol gaya="garis" ukuran="sedang" to={KOSONG[peran].to}>{KOSONG[peran].tombol}</Tombol>
        </div>
      ) : (
        <ul className="space-y-3">
          {daftar.map((r) => (
            <li key={r.id} className="rounded-xl border p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-redup">{formatTanggal(r.dibuat)} • {formatJam(r.dibuat)}</p>
                <span className={`rounded-full px-3 py-1 text-sm font-medium ${r.status === 'selesai' ? 'bg-utama-muda text-utama' : 'border bg-latar text-redup'}`}>
                  {r.status === 'selesai' ? 'Selesai' : 'Dibatalkan'}
                </span>
              </div>
              <h2 className="mt-1 text-lg font-bold">{cariKondisi(r.kondisi).ringkas}</h2>
              <p className="text-redup">{r.catatan}</p>
            </li>
          ))}
        </ul>
      )}

      <Catatan ikon={Lock}>Info kesehatan tidak disimpan di riwayat penolong.</Catatan>
    </div>
  )
}
