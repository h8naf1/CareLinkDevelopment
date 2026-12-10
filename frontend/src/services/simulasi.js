import { useSyncExternalStore } from 'react'

/**
 * SIMULASI: penyimpanan di browser untuk fitur yang API-nya belum ada di core-service
 * (akun, profil kesehatan, pengaturan, permintaan bantuan, riwayat).
 *
 * Tidak ada data yang dikirim ke server dan tidak ada penolong yang diberi tahu.
 * Halaman yang memakai data ini WAJIB menampilkan <LabelSimulasi />.
 *
 * TODO (Sprint 1): ganti isi fungsi di file ini dengan panggilan `api` dari ./api
 * saat kontrak REST API siap. Komponen halaman tidak perlu diubah.
 */
const KUNCI = 'carelink_simulasi'

const AWAL = {
  akun: null, // { nama, email }
  profil: {
    golonganDarah: '',
    penyakit: [],
    alergi: [],
    obatRutin: '',
    kontakNama: '',
    kontakNomor: '',
    bagikan: { golonganDarah: true, alergi: true, penyakit: true, obatRutin: false, kontak: true },
  },
  pengaturan: { terimaPermintaan: true, radius: 1000, jamTenang: false, izinLokasi: true, tampilkanPin: true },
  permintaan: null, // permintaan bantuan milik sendiri yang sedang aktif / baru selesai
  bantuan: null, // permintaan orang lain yang sedang dibantu
  riwayat: [], // { id, peran: 'minta' | 'bantu', kondisi, dibuat, selesai, status, catatan }
}

function muat() {
  try {
    // "Ingat saya" mati -> data ada di sessionStorage dan hilang saat tab ditutup
    const teks = sessionStorage.getItem(KUNCI) ?? localStorage.getItem(KUNCI)
    return teks ? { ...AWAL, ...JSON.parse(teks) } : AWAL
  } catch {
    return AWAL
  }
}

let data = muat()
const pendengar = new Set()

function ubah(sebagian) {
  data = { ...data, ...sebagian }
  try {
    const tempat = sessionStorage.getItem(KUNCI) ? sessionStorage : localStorage
    tempat.setItem(KUNCI, JSON.stringify(data))
  } catch {
    // Penyimpanan browser penuh atau diblokir: data tetap ada selama halaman terbuka
  }
  pendengar.forEach((f) => f())
}

export function useSimulasi() {
  return useSyncExternalStore(
    (f) => {
      pendengar.add(f)
      return () => pendengar.delete(f)
    },
    () => data,
  )
}

// ---------- Akun ----------

/** Kata sandi sengaja tidak diterima maupun disimpan oleh simulasi. */
export function masuk({ nama, email, ingat = true }) {
  const namaAkun = nama || (data.akun?.email === email ? data.akun.nama : email.split('@')[0])
  try {
    const teks = JSON.stringify(data)
    if (ingat) {
      sessionStorage.removeItem(KUNCI)
    } else {
      localStorage.removeItem(KUNCI)
      sessionStorage.setItem(KUNCI, teks)
    }
  } catch {
    // Lihat catatan di ubah()
  }
  ubah({ akun: { nama: namaAkun, email } })
}

/** Keluar sekaligus menghapus data kesehatan & riwayat dari browser ini. */
export function keluar() {
  try {
    sessionStorage.removeItem(KUNCI)
    localStorage.removeItem(KUNCI)
  } catch {
    // Lihat catatan di ubah()
  }
  data = AWAL
  pendengar.forEach((f) => f())
}

export const simpanProfil = (profil) => ubah({ profil })
export const simpanPengaturan = (baru) => ubah({ pengaturan: { ...data.pengaturan, ...baru } })

// ---------- Meminta bantuan ----------

export function buatPermintaan({ kondisi, catatan }) {
  ubah({ permintaan: { id: Date.now(), kondisi, catatan, dibuat: Date.now(), status: 'mencari' } })
}

export const ubahPermintaan = (baru) => ubah({ permintaan: { ...data.permintaan, ...baru } })

function tutupPermintaan(status, catatan) {
  const p = { ...data.permintaan, status, selesai: Date.now() }
  ubah({
    permintaan: p,
    riwayat: [{ id: p.id, peran: 'minta', kondisi: p.kondisi, dibuat: p.dibuat, selesai: p.selesai, status, catatan }, ...data.riwayat],
  })
}

export const selesaikanPermintaan = () => tutupPermintaan('selesai', data.permintaan.penolong ? `Dibantu ${data.permintaan.penolong}` : 'Tanpa penolong')
export const batalkanPermintaan = (alasan) => tutupPermintaan('dibatalkan', `Dibatalkan: ${alasan}`)

// ---------- Membantu orang lain ----------

/** Korban contoh untuk mencoba alur penolong. Bukan data orang sungguhan. */
export const KORBAN_CONTOH = {
  nama: 'Rina (contoh)',
  kondisi: 'sesak_napas',
  catatan: 'Di depan perpustakaan, lantai 1',
  info: [
    ['Golongan darah', 'O+'],
    ['Alergi', 'Penisilin, kacang'],
    ['Penyakit bawaan', 'Asma'],
  ],
}

export const mulaiMembantu = () =>
  ubah({ bantuan: { id: Date.now(), kondisi: KORBAN_CONTOH.kondisi, dibuat: Date.now(), status: 'menuju' } })

export const sampaiDiLokasi = () => ubah({ bantuan: { ...data.bantuan, status: 'sampai', tiba: Date.now() } })

export function selesaiMembantu() {
  const b = { ...data.bantuan, status: 'selesai', selesai: Date.now() }
  ubah({
    bantuan: b,
    riwayat: [
      { id: b.id, peran: 'bantu', kondisi: b.kondisi, dibuat: b.dibuat, selesai: b.selesai, status: 'selesai', catatan: `Membantu ${KORBAN_CONTOH.nama}` },
      ...data.riwayat,
    ],
  })
}
