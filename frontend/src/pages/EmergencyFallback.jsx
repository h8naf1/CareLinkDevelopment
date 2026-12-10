import { ChevronDown } from 'lucide-react'
import { Tombol119 } from '../components/ui.jsx'
import { DISCLAIMER, PANDUAN_P3K } from '../services/fallbackData'
import { LangkahP3K } from './DetailPanduan.jsx'

/**
 * Halaman Panduan Darurat & 119 (cadangan).
 * 100% statis: TIDAK memanggil API sama sekali, sehingga tetap bisa dibuka
 * saat core-service / db-core / ai-faskes-service dimatikan (uji SJK).
 */
export default function EmergencyFallback() {
  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-darurat-muda p-4 text-center">
        <h1 className="text-2xl font-bold text-darurat-tua">Panduan Darurat</h1>
        <p className="mt-1">Dalam keadaan darurat, prioritas pertama adalah menghubungi 119.</p>
        <Tombol119 className="mt-4 w-full" />
      </section>

      <p className="text-sm text-redup">{DISCLAIMER}</p>

      <div className="divide-y rounded-xl border">
        {PANDUAN_P3K.map((p) => (
          <details key={p.kategori} name="panduan" className="group">
            <summary className="flex min-h-14 list-none items-center justify-between px-4 font-semibold hover:bg-latar [&::-webkit-details-marker]:hidden">
              {p.judul}
              <ChevronDown size={18} aria-hidden="true" className="group-open:rotate-180" />
            </summary>
            <div className="space-y-5 px-4 pt-2 pb-5">
              <p className="text-darurat-tua"><b>Telepon 119 jika:</b> {p.telepon119}</p>
              <LangkahP3K langkah={p.langkah} />
            </div>
          </details>
        ))}
      </div>
    </div>
  )
}
