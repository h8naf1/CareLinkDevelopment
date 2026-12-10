import { useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { WifiOff } from 'lucide-react'

const langganan = (f) => {
  window.addEventListener('online', f)
  window.addEventListener('offline', f)
  return () => {
    window.removeEventListener('online', f)
    window.removeEventListener('offline', f)
  }
}

/** Menetap selama perangkat offline. Telepon 119 dan panduan P3K tidak butuh internet. */
export default function BannerOffline() {
  const online = useSyncExternalStore(langganan, () => navigator.onLine)
  return (
    <div role="status">
      {!online && (
        <p className="flex gap-2 border-b border-waspada-garis bg-waspada-muda px-4 py-2 text-sm">
          <WifiOff size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-waspada" />
          <span>
            Kamu sedang offline. Telepon 119 dan <Link to="/panduan-119" className="font-semibold underline">panduan P3K</Link> tetap bisa dipakai.
          </span>
        </p>
      )}
    </div>
  )
}
