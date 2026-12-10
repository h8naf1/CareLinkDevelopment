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

// Tempel token Sanctum (Bearer) di setiap request bila sudah login
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Token kedaluwarsa / tidak valid -> hapus agar user login ulang
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) localStorage.removeItem(TOKEN_KEY)
    return Promise.reject(error)
  },
)

export const auth = {
  simpanToken: (token) => localStorage.setItem(TOKEN_KEY, token),
  hapusToken: () => localStorage.removeItem(TOKEN_KEY),
  token: () => localStorage.getItem(TOKEN_KEY),
  sudahLogin: () => Boolean(localStorage.getItem(TOKEN_KEY)),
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
  return error.response.data?.message || 'Terjadi kesalahan. Coba lagi.'
}
