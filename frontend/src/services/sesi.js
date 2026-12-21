import { useSyncExternalStore } from 'react'
import { api, auth, EVENT_SESI_HABIS } from './api'
import { buatEcho, resetEcho } from './echo'
import { KONDISI } from './fallbackData'

/**
 * Data sesi CareLink: akun, profil kesehatan, permintaan bantuan, dan bantuan yang sedang diberikan.
 * Sumber datanya core-service (REST API); perubahan dari perangkat lain datang lewat Reverb:
 *   private-darurat           -> .permintaan.dibuat, .permintaan.status (semua user login)
 *   private-permintaan.{id}   -> .respon.diperbarui, .permintaan.status (korban & penolongnya)
 * Bila WebSocket mati, permintaan & bantuan aktif disegarkan berkala lewat REST (POLLING_MS).
 *
 * Yang hanya tersimpan di perangkat ini (belum ada API-nya): pengaturan radius / jam tenang,
 * riwayat, dan nilai bintang.
 */
const KUNCI_LOKAL = 'carelink_lokal'
const POLLING_MS = 15000

const PROFIL_KOSONG = {
  golonganDarah: '',
  penyakit: [],
  alergi: [],
  obatRutin: '',
  kontakNama: '',
  kontakNomor: '',
  bagikan: { golonganDarah: true, alergi: true, penyakit: true, obatRutin: false, kontak: true },
}

const PENGATURAN_AWAL = { terimaPermintaan: true, radius: 1000, jamTenang: false, izinLokasi: true, tampilkanPin: true }

const AWAL = {
  siap: false, // sesi sudah dicek ke server (atau memang belum login)
  akun: null, // { id, nama, email, noTelepon }
  profil: PROFIL_KOSONG,
  pengaturan: PENGATURAN_AWAL,
  permintaan: null, // permintaan bantuan milik sendiri
  bantuan: null, // permintaan orang lain yang sedang dibantu
  sekitar: [], // permintaan aktif orang lain yang diterima lewat Reverb / REST
  riwayat: [], // { id, peran: 'minta' | 'bantu', kondisi, dibuat, selesai, status, catatan }
}

// ---------- Penyimpanan lokal ----------

function muatLokal() {
  try {
    // Sisa versi simulasi (sebelum tersambung ke server): tidak dipakai lagi
    localStorage.removeItem('carelink_simulasi')
    sessionStorage.removeItem('carelink_simulasi')
    const teks = localStorage.getItem(KUNCI_LOKAL)
    if (!teks) return {}
    const { pengaturan, riwayat, permintaan, bantuan } = JSON.parse(teks)
    return { pengaturan: { ...PENGATURAN_AWAL, ...pengaturan }, riwayat: riwayat ?? [], permintaan, bantuan }
  } catch {
    return {}
  }
}

let data = { ...AWAL, ...muatLokal(), siap: !auth.sudahLogin() }
const pendengar = new Set()

function ubah(sebagian) {
  data = { ...data, ...sebagian }
  try {
    const { pengaturan, riwayat, permintaan, bantuan } = data
    localStorage.setItem(KUNCI_LOKAL, JSON.stringify({ pengaturan, riwayat, permintaan, bantuan }))
  } catch {
    // Penyimpanan browser penuh atau diblokir: data tetap ada selama halaman terbuka
  }
  pendengar.forEach((f) => f())
}

export function useSesi() {
  return useSyncExternalStore(
    (f) => {
      pendengar.add(f)
      return () => pendengar.delete(f)
    },
    () => data,
  )
}

export const ambilSesi = () => data

// ---------- Kategori: kondisi di frontend <-> kategori_darurat di server ----------

// Kondisi yang tidak punya kategori sendiri dikirim sebagai "Lainnya" dan namanya
// ditaruh di depan catatan, supaya penolong tetap tahu kondisinya.
const KATEGORI_KONDISI = { sesak_napas: 'Sesak Napas', kejang: 'Kejang' }
let kategoriCache = null

async function idKategori(kondisi) {
  if (!kategoriCache) kategoriCache = (await api.get('/kategori-darurat')).data
  const nama = KATEGORI_KONDISI[kondisi] ?? 'Lainnya'
  const k = kategoriCache.find((x) => x.nama_kategori === nama) ?? kategoriCache.find((x) => x.nama_kategori === 'Lainnya')
  if (!k) throw new Error('Kategori darurat belum tersedia di server.')
  return k.id
}

function catatanKeServer(kondisi, catatan) {
  if (KATEGORI_KONDISI[kondisi]) return catatan || null
  const k = KONDISI.find((x) => x.id === kondisi)
  if (kondisi === 'lainnya' || !k) return catatan || null
  return catatan ? `${k.ringkas}: ${catatan}` : k.ringkas
}

/** Mengembalikan { kondisi, catatan } dari nama kategori & catatan_singkat server. */
export function kondisiDariServer(namaKategori, catatanServer) {
  const catatan = catatanServer ?? ''
  const cocok = Object.entries(KATEGORI_KONDISI).find(([, nama]) => nama === namaKategori)
  if (cocok) return { kondisi: cocok[0], catatan }
  const awalan = KONDISI.find((k) => k.id !== 'lainnya' && !KATEGORI_KONDISI[k.id] && catatan.startsWith(k.ringkas))
  if (awalan) return { kondisi: awalan.id, catatan: catatan.slice(awalan.ringkas.length).replace(/^:\s*/, '') }
  return { kondisi: 'lainnya', catatan: namaKategori && namaKategori !== 'Lainnya' ? [namaKategori, catatan].filter(Boolean).join(': ') : catatan }
}

const waktu = (iso) => (iso ? new Date(iso).getTime() : null)
const STATUS_PERMINTAAN = { diminta: 'mencari', penolong_menuju: 'menuju', selesai: 'selesai', dibatalkan: 'dibatalkan' }
const masihAktif = (status) => status === 'mencari' || status === 'menuju'

/** Permintaan detail dari server -> bentuk yang dipakai halaman korban. */
function dariServer(p, lama = null) {
  const { kondisi, catatan } = kondisiDariServer(p.kategori?.nama_kategori, p.catatan_singkat)
  const respon = p.respon?.[0]
  return {
    ...lama,
    id: p.id,
    kondisi,
    catatan,
    lat: p.latitude,
    lng: p.longitude,
    dibuat: waktu(p.waktu_mulai) ?? lama?.dibuat ?? Date.now(),
    status: STATUS_PERMINTAAN[p.status] ?? p.status,
    selesai: waktu(p.waktu_selesai) ?? lama?.selesai ?? null,
    ...(respon && {
      penolong: respon.penolong?.name ?? lama?.penolong ?? 'Penolong',
      posisiPenolong: respon.latitude_penolong != null ? { lat: respon.latitude_penolong, lng: respon.longitude_penolong } : lama?.posisiPenolong,
      statusPenolong: respon.status_respon,
      direspons: waktu(respon.created_at) ?? lama?.direspons ?? Date.now(),
    }),
  }
}

// ---------- Riwayat (lokal) ----------

function catatRiwayat(entri) {
  if (data.riwayat.some((r) => r.id === entri.id && r.peran === entri.peran)) return
  ubah({ riwayat: [entri, ...data.riwayat].slice(0, 50) })
}

function tutupPermintaanLokal(status, catatan) {
  const p = data.permintaan
  if (!p) return
  const selesai = p.selesai ?? Date.now()
  ubah({ permintaan: { ...p, status, selesai } })
  catatRiwayat({ id: p.id, peran: 'minta', kondisi: p.kondisi, dibuat: p.dibuat, selesai, status, catatan })
}

function tutupBantuanLokal(status) {
  const b = data.bantuan
  if (!b || !masihAktif(b.status === 'sampai' ? 'menuju' : b.status)) return
  const selesai = Date.now()
  ubah({ bantuan: { ...b, status, selesai } })
  catatRiwayat({
    id: b.id, peran: 'bantu', kondisi: b.kondisi, dibuat: b.dibuat, selesai, status,
    catatan: status === 'selesai' ? `Membantu ${b.korban?.nama ?? 'korban'}` : 'Dibatalkan oleh peminta bantuan',
  })
}

// ---------- Realtime (Reverb) ----------

let channelPermintaan = null

function terapkanStatus(e) {
  const status = STATUS_PERMINTAAN[e.status] ?? e.status

  if (!masihAktif(status)) ubah({ sekitar: data.sekitar.filter((p) => p.id !== e.id) })

  if (data.permintaan?.id === e.id && data.permintaan.status !== status) {
    if (status === 'selesai') tutupPermintaanLokal('selesai', data.permintaan.penolong ? `Dibantu ${data.permintaan.penolong}` : 'Tanpa penolong')
    else if (status === 'dibatalkan') tutupPermintaanLokal('dibatalkan', 'Dibatalkan')
    else {
      ubah({ permintaan: { ...data.permintaan, status } })
      // Penolong baru datang: ambil nama & posisinya
      if (status === 'menuju') segarkanPermintaan()
    }
  }

  if (data.bantuan?.id === e.id && !masihAktif(status)) tutupBantuanLokal(status)
}

function langgananDarurat() {
  const echo = buatEcho()
  if (!echo) return
  echo
    .private('darurat')
    .listen('.permintaan.dibuat', (e) => {
      if (data.permintaan?.id === e.id || data.sekitar.some((p) => p.id === e.id)) return
      const { kondisi } = kondisiDariServer(e.kategori?.nama_kategori, '')
      const baru = { id: e.id, kondisi, lat: e.latitude, lng: e.longitude, dibuat: waktu(e.waktu_mulai), baru: true }
      ubah({ sekitar: [baru, ...data.sekitar] })
      pendengarSOS.forEach((f) => f(baru))
    })
    .listen('.permintaan.status', terapkanStatus)
}

function langgananPermintaan(id) {
  const echo = buatEcho()
  if (!echo) return
  if (channelPermintaan === id) return
  if (channelPermintaan) echo.leave(`permintaan.${channelPermintaan}`)
  channelPermintaan = id
  echo
    .private(`permintaan.${id}`)
    .listen('.respon.diperbarui', (e) => {
      const p = data.permintaan
      if (p?.id !== id) return
      ubah({
        permintaan: {
          ...p,
          status: masihAktif(p.status) ? 'menuju' : p.status,
          penolong: e.penolong?.name ?? p.penolong ?? 'Penolong',
          posisiPenolong: e.latitude_penolong != null ? { lat: e.latitude_penolong, lng: e.longitude_penolong } : p.posisiPenolong,
          statusPenolong: e.status_respon,
          direspons: p.direspons ?? Date.now(),
        },
      })
    })
    .listen('.permintaan.status', terapkanStatus)
}

function berhentiPermintaan() {
  if (channelPermintaan) buatEcho()?.leave(`permintaan.${channelPermintaan}`)
  channelPermintaan = null
}

/** SOS baru dari perangkat lain. Dipakai PendengarDarurat untuk notifikasi. */
const pendengarSOS = new Set()
export function dengarSOS(f) {
  pendengarSOS.add(f)
  return () => pendengarSOS.delete(f)
}

// ---------- Cadangan tanpa WebSocket: segarkan berkala ----------

async function segarkanPermintaan() {
  const p = data.permintaan
  if (!p || !masihAktif(p.status)) return
  try {
    const { data: server } = await api.get(`/permintaan/${p.id}`)
    const baru = dariServer(server, data.permintaan)
    if (baru.status === 'selesai') {
      ubah({ permintaan: { ...baru, status: p.status } })
      tutupPermintaanLokal('selesai', baru.penolong ? `Dibantu ${baru.penolong}` : 'Tanpa penolong')
    } else if (baru.status === 'dibatalkan') {
      tutupPermintaanLokal('dibatalkan', 'Dibatalkan')
    } else {
      ubah({ permintaan: baru })
    }
  } catch {
    // Server sedang mati: coba lagi di putaran berikutnya
  }
}

async function segarkanBantuan() {
  const b = data.bantuan
  if (!b || b.status === 'selesai' || b.status === 'dibatalkan') return
  try {
    const { data: server } = await api.get(`/permintaan/${b.id}`)
    const status = STATUS_PERMINTAAN[server.status]
    if (!masihAktif(status)) tutupBantuanLokal(status)
  } catch (error) {
    if (error.response?.status === 404 || error.response?.status === 403) ubah({ bantuan: null })
  }
}

let timer = null
function mulaiPolling() {
  clearInterval(timer)
  timer = setInterval(() => {
    segarkanPermintaan()
    segarkanBantuan()
  }, POLLING_MS)
}

// ---------- Akun ----------

const akunDariServer = (u) => ({ id: u.id, nama: u.name, email: u.email, noTelepon: u.no_telepon })

async function muatProfil() {
  const [profil, kontak] = await Promise.allSettled([api.get('/profil-kesehatan'), api.get('/kontak-darurat')])
  const p = profil.status === 'fulfilled' ? profil.value.data : null
  const k = kontak.status === 'fulfilled' ? kontak.value.data?.[0] : null
  const daftar = (teks) => (teks ? teks.split(',').map((s) => s.trim()).filter(Boolean) : [])
  ubah({
    profil: p || k
      ? {
          golonganDarah: p?.golongan_darah ?? '',
          penyakit: daftar(p?.riwayat_penyakit),
          alergi: daftar(p?.alergi),
          obatRutin: p?.obat_rutin ?? '',
          kontakId: k?.id ?? null,
          kontakNama: k?.nama_kontak ?? '',
          kontakNomor: k?.nomor_telepon ?? '',
          bagikan: {
            golonganDarah: p?.bagikan_golongan_darah ?? true,
            alergi: p?.bagikan_alergi ?? true,
            penyakit: p?.bagikan_riwayat_penyakit ?? true,
            obatRutin: p?.bagikan_obat_rutin ?? false,
            kontak: k?.bagikan_saat_darurat ?? true,
          },
        }
      : PROFIL_KOSONG,
  })
}

async function pulihkanPermintaan() {
  try {
    const { data: server } = await api.get('/permintaan/aktif')
    ubah({ permintaan: dariServer(server, data.permintaan?.id === server.id ? data.permintaan : null) })
    langgananPermintaan(server.id)
  } catch (error) {
    // 404 = tidak sedang SOS. Permintaan lokal yang masih "aktif" berarti sudah ditutup di perangkat lain.
    if (error.response?.status === 404 && masihAktif(data.permintaan?.status)) await segarkanPermintaan()
  }
}

/** Dipanggil setelah login, register, atau saat halaman dibuka dengan token tersimpan. */
async function mulaiSesi(user) {
  ubah({ akun: akunDariServer(user), siap: true })
  langgananDarurat()
  mulaiPolling()
  await Promise.allSettled([muatProfil(), pulihkanPermintaan(), segarkanBantuan()])
}

function bersihkan() {
  clearInterval(timer)
  channelPermintaan = null
  resetEcho()
  auth.hapusToken()
  try {
    localStorage.removeItem(KUNCI_LOKAL)
  } catch {
    // Lihat catatan di ubah()
  }
  data = { ...AWAL, siap: true }
  pendengar.forEach((f) => f())
}

export async function masuk({ email, password, ingat = true }) {
  const { data: hasil } = await api.post('/login', { email, password })
  resetEcho()
  auth.simpanToken(hasil.token, ingat)
  await mulaiSesi(hasil.user)
}

export async function daftar({ nama, email, password, noTelepon }) {
  const { data: hasil } = await api.post('/register', { name: nama, email, password, no_telepon: noTelepon })
  resetEcho()
  auth.simpanToken(hasil.token)
  await mulaiSesi(hasil.user)
}

/** Keluar sekaligus menghapus riwayat & pengaturan dari browser ini. */
export async function keluar() {
  try {
    await api.post('/logout')
  } catch {
    // Token tetap dihapus dari browser walau server tidak bisa dihubungi
  }
  bersihkan()
}

// Pulihkan sesi saat aplikasi dibuka
if (auth.sudahLogin()) {
  api
    .get('/me')
    .then(({ data: user }) => mulaiSesi(user))
    .catch((error) => {
      // 401 ditangani EVENT_SESI_HABIS. Server mati: tetap pakai data lokal, coba lagi nanti.
      if (error.response?.status !== 401) ubah({ siap: true })
    })
}
window.addEventListener(EVENT_SESI_HABIS, bersihkan)

// ---------- Profil & pengaturan ----------

export async function simpanProfil(profil) {
  await api.put('/profil-kesehatan', {
    golongan_darah: profil.golonganDarah || null,
    alergi: profil.alergi.join(', ') || null,
    riwayat_penyakit: profil.penyakit.join(', ') || null,
    obat_rutin: profil.obatRutin || null,
    bagikan_golongan_darah: profil.bagikan.golonganDarah,
    bagikan_alergi: profil.bagikan.alergi,
    bagikan_riwayat_penyakit: profil.bagikan.penyakit,
    bagikan_obat_rutin: profil.bagikan.obatRutin,
  })

  let kontakId = data.profil.kontakId ?? null
  const kontak = { nama_kontak: profil.kontakNama, hubungan: 'Kontak darurat', nomor_telepon: profil.kontakNomor, bagikan_saat_darurat: profil.bagikan.kontak }
  if (profil.kontakNama && profil.kontakNomor) {
    kontakId = kontakId
      ? (await api.put(`/kontak-darurat/${kontakId}`, kontak)).data.id
      : (await api.post('/kontak-darurat', kontak)).data.id
  } else if (kontakId) {
    await api.delete(`/kontak-darurat/${kontakId}`)
    kontakId = null
  }
  ubah({ profil: { ...profil, kontakId } })
}

/** Radius, jam tenang, dan "terima permintaan" disimpan di perangkat; izin lokasi & pin juga ke server. */
export async function simpanPengaturan(baru) {
  ubah({ pengaturan: { ...data.pengaturan, ...baru } })
  const keServer = {}
  if ('izinLokasi' in baru) keServer.izin_lokasi = baru.izinLokasi
  if ('tampilkanPin' in baru) keServer.tampilkan_pin = baru.tampilkanPin
  if (data.akun && Object.keys(keServer).length) await api.patch('/me/pengaturan', keServer)
}

// ---------- Meminta bantuan ----------

export async function buatPermintaan({ kondisi, catatan, lat, lng }) {
  try {
    const { data: server } = await api.post('/permintaan', {
      kategori_id: await idKategori(kondisi),
      latitude: lat,
      longitude: lng,
      catatan_singkat: catatanKeServer(kondisi, catatan),
    })
    ubah({ permintaan: { ...dariServer(server), kondisi, catatan } })
    langgananPermintaan(server.id)
  } catch (error) {
    // 409: masih ada permintaan aktif (mis. dibuat dari HP lain). Tampilkan yang itu.
    if (error.response?.status === 409) {
      await pulihkanPermintaan()
      return
    }
    throw error
  }
}

export async function selesaikanPermintaan() {
  const p = data.permintaan
  await api.post(`/permintaan/${p.id}/selesai`)
  berhentiPermintaan()
  tutupPermintaanLokal('selesai', p.penolong ? `Dibantu ${p.penolong}` : 'Tanpa penolong')
}

export async function batalkanPermintaan(alasan) {
  const p = data.permintaan
  await api.post(`/permintaan/${p.id}/batal`)
  berhentiPermintaan()
  tutupPermintaanLokal('dibatalkan', `Dibatalkan: ${alasan}`)
}

/** Nilai bintang untuk penolong. Belum ada API-nya, jadi hanya tersimpan di perangkat ini. */
export const beriNilai = (bintang) => ubah({ permintaan: { ...data.permintaan, bintang } })

// ---------- Membantu orang lain ----------

/** Permintaan aktif di sekitar lokasi penolong (tanpa nama & catatan korban). */
export async function muatSekitar({ lat, lng }, radius) {
  const { data: daftarServer } = await api.get('/permintaan/sekitar', { params: { lat, lng, radius } })
  const sekitar = daftarServer.map((p) => ({
    id: p.id,
    kondisi: kondisiDariServer(p.kategori?.nama_kategori, '').kondisi,
    lat: p.latitude,
    lng: p.longitude,
    dibuat: waktu(p.waktu_mulai),
    jarakMeter: p.jarak_meter,
  }))
  ubah({ sekitar })
  return sekitar
}

/** Data medis korban yang diizinkan, sebagai baris KartuMedis. */
function infoKorban(k) {
  const p = k.profil ?? {}
  const kontak = (k.kontak_darurat ?? []).map((c) => `${c.nama_kontak}, ${c.nomor_telepon}`).join('; ')
  return [
    ['Golongan darah', p.golongan_darah],
    ['Alergi', p.alergi],
    ['Penyakit bawaan', p.riwayat_penyakit],
    ['Obat rutin', p.obat_rutin],
    ['Kontak darurat', kontak],
  ].filter(([, isi]) => isi)
}

async function lengkapiBantuan(id) {
  const [detail, korban] = await Promise.all([api.get(`/permintaan/${id}`), api.get(`/permintaan/${id}/profil-korban`)])
  const { kondisi, catatan } = kondisiDariServer(detail.data.kategori?.nama_kategori, detail.data.catatan_singkat)
  const b = data.bantuan
  if (b?.id !== id) return
  ubah({
    bantuan: {
      ...b,
      kondisi,
      catatan,
      lat: detail.data.latitude,
      lng: detail.data.longitude,
      dibuat: waktu(detail.data.waktu_mulai) ?? b.dibuat,
      korban: { nama: korban.data.nama, noTelepon: korban.data.no_telepon, info: infoKorban(korban.data) },
    },
  })
}

export async function mulaiMembantu(permintaan, { lat, lng }) {
  const { data: respon } = await api.post(`/permintaan/${permintaan.id}/respon`, { latitude_penolong: lat, longitude_penolong: lng })
  ubah({
    bantuan: { id: permintaan.id, responId: respon.id, kondisi: permintaan.kondisi, lat: permintaan.lat, lng: permintaan.lng, dibuat: permintaan.dibuat, status: 'menuju' },
    sekitar: data.sekitar.filter((p) => p.id !== permintaan.id),
  })
  await lengkapiBantuan(permintaan.id)
}

/** Kirim posisi terbaru penolong ke korban (dipanggil berkala selama menuju lokasi). */
export async function kirimPosisiPenolong({ lat, lng }) {
  const b = data.bantuan
  if (!b || b.status !== 'menuju') return
  await api.patch(`/respon/${b.responId}`, { latitude_penolong: lat, longitude_penolong: lng })
}

export async function sampaiDiLokasi() {
  const b = data.bantuan
  await api.patch(`/respon/${b.responId}`, { status_respon: 'tiba' })
  ubah({ bantuan: { ...b, status: 'sampai', tiba: Date.now() } })
}

/** Penolong menutup SOS, mis. korban tidak bisa menekan tombolnya sendiri. */
export async function selesaiMembantu() {
  const b = data.bantuan
  await api.post(`/permintaan/${b.id}/selesai`)
  tutupBantuanLokal('selesai')
}

export const lupakanBantuan = () => ubah({ bantuan: null })
