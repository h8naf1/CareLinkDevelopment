import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import TombolSOS from '../components/TombolSOS.jsx'
import { DISCLAIMER, PANDUAN_P3K } from '../services/fallbackData'

/**
 * Halaman Panduan Darurat & 119 (cadangan).
 * 100% statis: TIDAK memanggil API sama sekali, sehingga tetap bisa dibuka
 * saat core-service / db-core / ai-faskes-service dimatikan (uji SJK).
 */
export default function EmergencyFallback() {
  const [terbuka, setTerbuka] = useState(PANDUAN_P3K[0].kategori)

  return (
    <div className="space-y-4">
      <section className="rounded-xl bg-red-50 p-4 text-center">
        <h1 className="text-xl font-bold text-red-700">Panduan Darurat</h1>
        <p className="mt-1 text-sm text-red-800">
          Dalam keadaan darurat, prioritas pertama adalah menghubungi 119.
        </p>
        <TombolSOS className="mt-3 w-full" />
      </section>

      <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">{DISCLAIMER}</p>

      <div className="space-y-2">
        {PANDUAN_P3K.map((p) => (
          <div key={p.kategori} className="rounded-xl bg-white shadow-sm">
            <button
              type="button"
              onClick={() => setTerbuka(terbuka === p.kategori ? null : p.kategori)}
              className="flex w-full items-center justify-between p-4 text-left font-semibold"
            >
              {p.judul}
              <ChevronDown className={terbuka === p.kategori ? 'rotate-180' : ''} size={18} />
            </button>
            {terbuka === p.kategori && (
              <ol className="list-decimal space-y-1 px-8 pb-4 text-sm">
                {p.langkah.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ol>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
