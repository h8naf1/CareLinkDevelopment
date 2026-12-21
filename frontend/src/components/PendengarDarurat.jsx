import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { cariKondisi } from '../services/fallbackData'
import { formatJarak, jarakKm } from '../services/geo'
import { useLokasi } from '../services/lokasi.jsx'
import { dengarSOS, useSesi } from '../services/sesi'

const dalamJamTenang = () => {
  const jam = new Date().getHours()
  return jam >= 22 || jam < 6
}

/**
 * Memunculkan notifikasi saat ada SOS baru (Reverb .permintaan.dibuat) dalam radius pengguna.
 * Hanya bekerja selama CareLink terbuka di browser; belum ada push notification di latar belakang.
 */
export default function PendengarDarurat() {
  const navigate = useNavigate()
  const { akun, pengaturan, bantuan } = useSesi()
  const { pusat, status } = useLokasi(Boolean(akun))

  // Nilai terbaru dibaca lewat ref supaya langganan tidak dibuat ulang setiap GPS bergerak
  const terkini = useRef({})
  terkini.current = { pusat, status, pengaturan, bantuan }

  useEffect(() => {
    if (!akun) return undefined
    return dengarSOS((sos) => {
      const { pusat: saya, status: statusLokasi, pengaturan: atur, bantuan: b } = terkini.current
      if (!atur.terimaPermintaan || (atur.jamTenang && dalamJamTenang())) return
      if (b && (b.status === 'menuju' || b.status === 'sampai')) return

      const km = jarakKm(saya, sos)
      // Tanpa GPS jarak tidak bisa dipercaya: tetap beri tahu, tanpa menyebut jarak
      if (statusLokasi === 'aktif' && km * 1000 > atur.radius) return

      const kondisi = cariKondisi(sos.kondisi).ringkas
      const judul = statusLokasi === 'aktif' ? `Ada yang butuh bantuan ${formatJarak(km)} darimu` : 'Ada yang butuh bantuan di sekitarmu'
      const buka = () => navigate(`/bantu?id=${sos.id}`)

      toast.error(judul, { description: kondisi, duration: 60000, action: { label: 'Lihat', onClick: buka } })

      if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
        const n = new Notification(`CareLink: ${judul}`, { body: kondisi, tag: `sos-${sos.id}`, requireInteraction: true })
        n.onclick = () => {
          window.focus()
          buka()
          n.close()
        }
      }
    })
  }, [akun, navigate])

  return null
}
