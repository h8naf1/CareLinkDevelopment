import Echo from 'laravel-echo'
import Pusher from 'pusher-js'
import { auth } from './api'

/**
 * Koneksi WebSocket ke Laravel Reverb (kontainer realtime-geo-service)
 * lewat Nginx di path /app. Dipakai untuk notifikasi darurat real-time (KB-04).
 * Belum dipakai halaman mana pun: menunggu event & channel dari core-service.
 *
 * Contoh pemakaian:
 *   const echo = buatEcho()
 *   echo?.private('darurat').listen('.permintaan.dibuat', (e) => console.log(e))  // privat: wajib login
 *   const berhenti = pantauKoneksi((status) => ...) // 'connected' | 'unavailable' | ...
 *
 * Panggil resetEcho() saat login dan logout, supaya langganan channel privat
 * milik akun sebelumnya ikut terputus.
 */
window.Pusher = Pusher

const KUNCI = import.meta.env.VITE_REVERB_APP_KEY
// Nilai contoh di .env.example; kalau masih ini berarti .env belum diisi
const KUNCI_CONTOH = 'ganti_reverb_key'

let instance = null

/** Mengembalikan null bila VITE_REVERB_APP_KEY belum diisi. */
export function buatEcho() {
  if (instance) return instance
  if (!KUNCI || KUNCI === KUNCI_CONTOH) {
    console.warn('[echo] VITE_REVERB_APP_KEY belum diisi, WebSocket tidak dinyalakan.')
    return null
  }

  // Default: host & port yang sama dengan halaman (lewat Nginx), jadi cocok
  // untuk localhost:8080 maupun https://carelink.my.id tanpa ubah konfigurasi.
  const scheme = import.meta.env.VITE_REVERB_SCHEME || window.location.protocol.replace(':', '')
  const port = import.meta.env.VITE_REVERB_PORT || window.location.port || (scheme === 'https' ? 443 : 80)

  instance = new Echo({
    broadcaster: 'reverb',
    key: KUNCI,
    wsHost: import.meta.env.VITE_REVERB_HOST || window.location.hostname,
    wsPort: port,
    wssPort: port,
    forceTLS: scheme === 'https',
    enabledTransports: ['ws', 'wss'],
    // Channel privat diotorisasi core-service memakai token Sanctum.
    // Header dibaca setiap otorisasi, jadi token selalu yang terbaru.
    channelAuthorization: {
      transport: 'ajax',
      endpoint: '/api/broadcasting/auth',
      headersProvider: () => ({ Accept: 'application/json', Authorization: `Bearer ${auth.token() ?? ''}` }),
    },
  })

  return instance
}

export function resetEcho() {
  instance?.disconnect()
  instance = null
}

/** Pantau status koneksi. Mengembalikan fungsi untuk berhenti memantau. */
export function pantauKoneksi(onStatus) {
  const koneksi = buatEcho()?.connector.pusher.connection
  if (!koneksi) {
    onStatus('unavailable')
    return () => {}
  }
  const teruskan = ({ current }) => onStatus(current)
  onStatus(koneksi.state)
  koneksi.bind('state_change', teruskan)
  return () => koneksi.unbind('state_change', teruskan)
}
