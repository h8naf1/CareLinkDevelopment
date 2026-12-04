/**
 * Data cadangan yang ikut masuk ke hasil build frontend.
 * Tetap bisa ditampilkan walau core-service, db-core, atau ai-faskes-service mati
 * (skenario uji docker stop SJK). Isi diselaraskan dengan
 * services/ai-faskes-service/fallback_p3k.json & fallback_faskes.json.
 */

export const NOMOR_DARURAT = '119'

export const DISCLAIMER =
  'Panduan ini hanya pertolongan pertama, BUKAN pengganti tenaga medis. ' +
  'Segera hubungi 119 atau bawa korban ke fasilitas kesehatan terdekat.'

// Lokasi default peta bila izin lokasi ditolak: Kampus Terpadu UII
export const LOKASI_DEFAULT = { lat: -7.6874, lng: 110.4109 }

export const PANDUAN_P3K = [
  {
    kategori: 'pingsan',
    judul: 'Pingsan',
    langkah: [
      'Baringkan korban telentang di tempat yang aman dan datar.',
      'Angkat kedua kaki korban sekitar 30 cm.',
      'Longgarkan pakaian yang ketat.',
      'Jika tidak bernapas normal, hubungi 119 dan mulai CPR bila terlatih.',
      'Jika muntah, miringkan tubuh korban agar tidak tersedak.',
    ],
  },
  {
    kategori: 'perdarahan',
    judul: 'Perdarahan',
    langkah: [
      'Tekan luka dengan kain bersih secara kuat dan terus-menerus.',
      'Jika darah merembes, tambahkan kain tanpa mengangkat kain pertama.',
      'Posisikan bagian yang luka lebih tinggi dari jantung bila bisa.',
      'Jangan mencabut benda yang menancap.',
      'Hubungi 119 bila perdarahan deras atau tidak berhenti.',
    ],
  },
  {
    kategori: 'sesak_napas',
    judul: 'Sesak napas',
    langkah: [
      'Dudukkan korban tegak dan sedikit condong ke depan.',
      'Longgarkan pakaian yang ketat.',
      'Bantu korban memakai inhaler miliknya bila ada.',
      'Hubungi 119 bila bibir membiru atau sulit bicara.',
    ],
  },
  {
    kategori: 'kejang',
    judul: 'Kejang',
    langkah: [
      'Jauhkan benda keras atau tajam dari sekitar korban.',
      'Lindungi kepala dengan alas lembut.',
      'Jangan menahan gerakan dan jangan memasukkan apa pun ke mulut.',
      'Setelah kejang berhenti, miringkan korban ke posisi pemulihan.',
      'Hubungi 119 bila kejang lebih dari 5 menit.',
    ],
  },
  {
    kategori: 'luka_bakar',
    judul: 'Luka bakar',
    langkah: [
      'Jauhkan korban dari sumber panas.',
      'Aliri luka dengan air mengalir bersuhu biasa selama 20 menit.',
      'Tutup luka dengan kain bersih secara longgar.',
      'Jangan oleskan pasta gigi, mentega, kecap, atau es.',
    ],
  },
  {
    kategori: 'kecelakaan_lalu_lintas',
    judul: 'Kecelakaan lalu lintas',
    langkah: [
      'Amankan lokasi dan nyalakan lampu hazard.',
      'Hubungi 119 dan sebutkan jumlah korban.',
      'Jangan melepas helm atau memindahkan korban kecuali ada bahaya.',
      'Hentikan perdarahan dengan menekan luka.',
    ],
  },
]

export const FASKES_CADANGAN = [
  { nama: 'RSUP Dr. Sardjito', latitude: -7.7685, longitude: 110.3735 },
  { nama: 'RS Bethesda Yogyakarta', latitude: -7.7834, longitude: 110.3779 },
  { nama: 'RS Panti Rapih', latitude: -7.7766, longitude: 110.3773 },
  { nama: 'RS PKU Muhammadiyah Yogyakarta', latitude: -7.8006, longitude: 110.3626 },
  { nama: 'RS JIH Yogyakarta', latitude: -7.7578, longitude: 110.403 },
  { nama: 'RSUD Sleman', latitude: -7.7161, longitude: 110.3517 },
  { nama: 'Puskesmas Ngaglik I', latitude: -7.7136, longitude: 110.4067 },
]
