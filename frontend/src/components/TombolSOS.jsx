import { Phone } from 'lucide-react'
import { NOMOR_DARURAT } from '../services/fallbackData'

/** Tombol telepon 119 yang selalu tersedia (tidak bergantung pada backend). */
export default function TombolSOS({ className = '' }) {
  return (
    <a
      href={`tel:${NOMOR_DARURAT}`}
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 font-bold text-white shadow-lg hover:bg-red-700 active:scale-95 ${className}`}
    >
      <Phone size={20} /> Telepon {NOMOR_DARURAT}
    </a>
  )
}
