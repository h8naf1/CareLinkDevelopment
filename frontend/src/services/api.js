import axios from 'axios'

/**
 * Klien REST API CareLink.
 * Semua request lewat Nginx api-gateway:
 *   /api/*            -> core-service (Laravel)
 *   /api/assistant/*  -> ai-faskes-service (PHP)
 */
const TOKEN_KEY = 'carelink_token'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 10000,
  headers: { Accept: 'application/json' },
})

/** Dipancarkan ke window saat server menolak token (401), supaya sesi.js ikut keluar. */
export const EVENT_SESI_HABIS = 'carelink:sesi-habis'

function bacaToken() {
  try {
    // "Ingat saya" mati -> token di sessionStorage dan hilang saat tab ditutup
    return sessionStorage.getItem(TOKEN_KEY) ?? localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

function hapusToken() {
  try {
    sessionStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Penyimpanan browser diblokir: tidak ada yang perlu dihapus
  }
}

// Tempel token Sanctum (Bearer) di setiap request bila sudah login
api.interceptors.request.use((config) => {
  const token = bacaToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Token kedaluwarsa / tidak valid -> hapus agar user login ulang
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && bacaToken()) {
      hapusToken()
      window.dispatchEvent(new Event(EVENT_SESI_HABIS))
    }
    return Promise.reject(error)
  },
)

export const auth = {
  simpanToken: (token, ingat = true) => {
    hapusToken()
    ;(ingat ? localStorage : sessionStorage).setItem(TOKEN_KEY, token)
  },
  hapusToken,
  token: bacaToken,
  sudahLogin: () => Boolean(bacaToken()),
}

/** Cek kesehatan core-service. Mengembalikan false bila service mati. */
export async function cekCoreService() {
  try {
    const { data } = await api.get('/health', { timeout: 4000 })
    return data
  } catch {
    return false
  }
}

/** Endpoint ai-faskes-service */
export const assistant = {
  panduan: (payload) => api.post('/assistant/guidance', payload),
  faskes: (lat, lng, radius = 5000) =>
    api.get('/assistant/faskes', { params: { lat, lng, radius }, timeout: 8000 }),
}

/** Pesan error yang ramah untuk ditampilkan di toast */
export function pesanError(error) {
  if (!error.response) return 'Server tidak bisa dihubungi. Dalam keadaan darurat, telepon 119.'
  // 422 Laravel: tampilkan pesan validasi pertama, lebih jelas daripada "The given data was invalid"
  const galat = error.response.data?.errors
  if (galat) return Object.values(galat)[0]?.[0] ?? 'Data belum lengkap.'
  return error.response.data?.message || 'Terjadi kesalahan. Coba lagi.'
}
