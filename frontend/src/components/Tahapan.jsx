import { Check } from 'lucide-react'

/** Garis waktu status bantuan. tahap: [{ judul, isi, status: 'selesai' | 'aktif' | 'nanti' }] */
export default function Tahapan({ tahap }) {
  return (
    <ol>
      {tahap.map(({ judul, isi, status }, i) => (
        <li key={judul} aria-current={status === 'aktif' ? 'step' : undefined} className="relative flex gap-4 pb-6 last:pb-0">
          {i < tahap.length - 1 && <span aria-hidden="true" className="absolute top-7 bottom-0 left-[13px] w-0.5 bg-garis" />}
          <span
            aria-hidden="true"
            className={`grid size-7 shrink-0 place-items-center rounded-full ${status === 'selesai' ? 'bg-utama text-white' : status === 'aktif' ? 'border-2 border-waspada bg-waspada-muda' : 'border-2 bg-white'}`}
          >
            {status === 'selesai' ? <Check size={16} /> : <span className={`size-2 rounded-full ${status === 'aktif' ? 'bg-waspada' : 'bg-slate-300'}`} />}
          </span>
          <div className={status === 'nanti' ? 'text-redup' : ''}>
            <p className="font-semibold">{judul}</p>
            <p className="text-sm text-redup">{isi}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}
