import { useState } from 'react'
import { toast } from 'sonner'
import { Siren } from 'lucide-react'
import TombolSOS from '../components/TombolSOS.jsx'
import { assistant, pesanError } from '../services/api'
import { DISCLAIMER, PANDUAN_P3K } from '../services/fallbackData'

/**
 * Kerangka halaman Darurat (KB-03 & KB-05).
 * TODO (Sprint 1, Aufaa & Dzakki): kirim "Saya butuh bantuan" ke core-service
 * sesuai kontrak REST API, lalu pakai id permintaan asli untuk panduan AI.
 */
export default function Darurat() {
  const [kategori, setKategori] = useState('perdarahan')
  const [panduan, setPanduan] = useState(null)
  const [memuat, setMemuat] = useState(false)

  async function mintaPanduan() {
    setMemuat(true)
    try {
      // id_permintaan sementara = 1 sampai endpoint permintaan_bantuan tersedia
      const { data } = await assistant.panduan({ id_permintaan: 1, kategori_kondisi: kategori })
      setPanduan({ ...data.data, disclaimer: data.disclaimer })
    } catch (error) {
      // ai-faskes-service mati -> tampilkan panduan statis lokal
      toast.error(pesanError(error))
      const lokal = PANDUAN_P3K.find((p) => p.kategori === kategori) ?? PANDUAN_P3K[0]
      setPanduan({ ...lokal, sumber: 'lokal', disclaimer: DISCLAIMER })
    } finally {
      setMemuat(false)
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="flex items-center gap-2 text-xl font-bold">
        <Siren className="text-red-600" /> Saya butuh bantuan
      </h1>

      <label className="block text-sm font-medium">
        Kategori kondisi
        <select
          value={kategori}
          onChange={(e) => setKategori(e.target.value)}
          className="mt-1 w-full rounded-lg border bg-white p-2"
        >
          {PANDUAN_P3K.map((p) => (
            <option key={p.kategori} value={p.kategori}>
              {p.judul}
            </option>
          ))}
        </select>
      </label>

      <button
        type="button"
        onClick={mintaPanduan}
        disabled={memuat}
        className="w-full rounded-xl bg-slate-800 py-3 font-semibold text-white disabled:opacity-50"
      >
        {memuat ? 'Memuat panduan...' : 'Tampilkan panduan P3K'}
      </button>

      <TombolSOS className="w-full" />

      {panduan && (
        <section className="rounded-xl bg-white p-4 shadow">
          <h2 className="font-semibold">{panduan.judul}</h2>
          <p className="text-xs text-slate-400">Sumber: {panduan.sumber}</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
            {panduan.langkah.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ol>
          <p className="mt-3 rounded bg-amber-50 p-2 text-xs text-amber-800">{panduan.disclaimer}</p>
        </section>
      )}
    </div>
  )
}
