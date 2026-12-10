/**
 * Data cadangan yang ikut masuk ke hasil build frontend.
 * Tetap bisa ditampilkan walau core-service, db-core, atau ai-faskes-service mati
 * (skenario uji docker stop SJK). Isi diselaraskan dengan
 * services/ai-faskes-service/fallback_p3k.json & fallback_faskes.json.
 *
 * TODO (tim): "alergi_berat" dan "gula_darah_rendah" ada di desain tetapi belum ada
 * di fallback_p3k.json. Isinya mengikuti P3K umum dan WAJIB dicek tenaga medis
 * sebelum demo.
 */

export const NOMOR_DARURAT = '119'

export const DISCLAIMER =
  'Panduan ini hanya pertolongan pertama, BUKAN pengganti tenaga medis. ' +
  'Segera hubungi 119 atau bawa korban ke fasilitas kesehatan terdekat.'

// Lokasi default peta bila izin lokasi ditolak: Kampus Terpadu UII
export const LOKASI_DEFAULT = { lat: -7.6874, lng: 110.4109 }

/** langkah: [judul singkat, penjelasan]; kata: kata kunci untuk pencarian di Chatbot */
export const PANDUAN_P3K = [
  {
    kategori: 'sesak_napas',
    judul: 'Sesak napas / asma',
    kata: ['sesak', 'asma', 'napas', 'nafas', 'mengi', 'inhaler'],
    telepon119: 'Bibir atau kuku membiru, sulit bicara, atau tidak membaik setelah inhaler.',
    langkah: [
      ['Tenangkan', 'Bantu duduk tegak, sedikit condong ke depan.'],
      ['Inhaler', 'Bantu pakai inhaler miliknya sesuai petunjuk.'],
      ['Longgarkan', 'Longgarkan pakaian yang ketat di leher dan dada.'],
      ['Pantau', 'Perhatikan napas dan kesadaran setiap beberapa menit.'],
      ['Tunggu', 'Tetap temani sampai bantuan profesional datang.'],
    ],
  },
  {
    kategori: 'alergi_berat',
    judul: 'Reaksi alergi berat',
    kata: ['alergi', 'anafilaksis', 'bengkak', 'ruam', 'gatal', 'biduran'],
    telepon119: 'Bibir, wajah, atau lidah membengkak, sulit bernapas, atau korban lemas dan pingsan.',
    langkah: [
      ['Telepon 119', 'Sebutkan bahwa ini dugaan reaksi alergi berat.'],
      ['Jauhkan pemicu', 'Hentikan kontak dengan makanan, obat, atau sengatan penyebabnya.'],
      ['Bantu obatnya', 'Bila korban punya suntikan adrenalin dari dokter, bantu memakainya sesuai petunjuk.'],
      ['Atur posisi', 'Baringkan korban. Jika sesak, biarkan duduk. Jangan menyuruhnya berdiri atau berjalan.'],
      ['Pantau', 'Perhatikan napasnya. Jika berhenti bernapas normal, mulai CPR bila terlatih.'],
    ],
  },
  {
    kategori: 'gula_darah_rendah',
    judul: 'Gula darah rendah',
    kata: ['gula', 'lemas', 'diabetes', 'gemetar', 'keringat dingin', 'hipoglikemia'],
    telepon119: 'Korban tidak sadar, kejang, tidak bisa menelan, atau tidak membaik dalam 15 menit.',
    langkah: [
      ['Dudukkan', 'Bantu korban duduk dan pastikan ia sadar serta bisa menelan.'],
      ['Beri gula', 'Beri minuman manis (bukan yang tanpa gula), permen, atau gula pasir.'],
      ['Tunggu 10 sampai 15 menit', 'Jika belum membaik, ulangi sekali lagi.'],
      ['Lanjut makan', 'Setelah membaik, beri makanan ringan dan tetap temani.'],
    ],
  },
  {
    kategori: 'kejang',
    judul: 'Kejang',
    kata: ['kejang', 'epilepsi', 'ayan', 'step'],
    telepon119: 'Kejang lebih dari 5 menit, berulang, atau korban tidak sadar kembali.',
    langkah: [
      ['Amankan sekitar', 'Jauhkan benda keras atau tajam dari sekitar korban.'],
      ['Lindungi kepala', 'Beri alas lembut di bawah kepalanya.'],
      ['Jangan ditahan', 'Jangan menahan gerakan dan jangan memasukkan apa pun ke mulut.'],
      ['Catat waktu', 'Hitung berapa lama kejang berlangsung.'],
      ['Miringkan', 'Setelah kejang berhenti, miringkan korban ke posisi pemulihan.'],
    ],
  },
  {
    kategori: 'pingsan',
    judul: 'Pingsan',
    kata: ['pingsan', 'tidak sadar', 'semaput'],
    telepon119: 'Korban tidak bernapas normal atau tidak sadar kembali dalam 1 menit.',
    langkah: [
      ['Baringkan', 'Baringkan korban telentang di tempat yang aman dan datar.'],
      ['Angkat kaki', 'Angkat kedua kaki korban sekitar 30 cm.'],
      ['Longgarkan', 'Longgarkan pakaian yang ketat di leher dan pinggang.'],
      ['Cek napas', 'Jika tidak bernapas normal, hubungi 119 dan mulai CPR bila terlatih.'],
      ['Miringkan bila muntah', 'Miringkan tubuh korban agar tidak tersedak.'],
    ],
  },
  {
    kategori: 'perdarahan',
    judul: 'Perdarahan',
    kata: ['darah', 'luka', 'berdarah', 'perdarahan', 'sayat', 'tusuk'],
    telepon119: 'Perdarahan deras, tidak berhenti, atau ada benda menancap.',
    langkah: [
      ['Tekan luka', 'Tekan dengan kain bersih secara kuat dan terus-menerus.'],
      ['Tambah kain', 'Jika darah merembes, tambahkan kain tanpa mengangkat kain pertama.'],
      ['Tinggikan', 'Posisikan bagian yang luka lebih tinggi dari jantung bila bisa.'],
      ['Jangan dicabut', 'Jangan mencabut benda yang menancap. Tekan di sekitarnya.'],
    ],
  },
  {
    kategori: 'patah_tulang',
    judul: 'Dugaan patah tulang',
    kata: ['patah', 'tulang', 'jatuh', 'terkilir', 'keseleo', 'cedera'],
    telepon119: 'Dugaan patah di leher, punggung, atau paha, atau tulang terlihat keluar.',
    langkah: [
      ['Jangan digerakkan', 'Biarkan bagian yang diduga patah pada posisinya.'],
      ['Topang', 'Topang dengan bantal, kain, atau benda kaku sebagai bidai.'],
      ['Kompres dingin', 'Bungkus es dengan kain untuk mengurangi bengkak.'],
      ['Jangan diluruskan', 'Jangan mencoba meluruskan tulang.'],
    ],
  },
  {
    kategori: 'luka_bakar',
    judul: 'Luka bakar',
    kata: ['bakar', 'panas', 'terbakar', 'melepuh', 'air panas'],
    telepon119: 'Luka luas, dalam, atau mengenai wajah, tangan, dan kelamin.',
    langkah: [
      ['Jauhkan', 'Jauhkan korban dari sumber panas.'],
      ['Aliri air', 'Aliri luka dengan air mengalir bersuhu biasa selama 20 menit.'],
      ['Tutup longgar', 'Tutup luka dengan kain bersih secara longgar.'],
      ['Jangan dioles', 'Jangan oleskan pasta gigi, mentega, kecap, atau es.'],
    ],
  },
  {
    kategori: 'kecelakaan_lalu_lintas',
    judul: 'Kecelakaan lalu lintas',
    kata: ['kecelakaan', 'tabrakan', 'motor', 'mobil'],
    telepon119: 'Selalu, dan sebutkan lokasi serta jumlah korban.',
    langkah: [
      ['Amankan lokasi', 'Nyalakan lampu hazard dan beri tanda peringatan.'],
      ['Telepon 119', 'Sebutkan lokasi dan jumlah korban.'],
      ['Jangan dipindah', 'Jangan melepas helm atau memindahkan korban kecuali ada bahaya.'],
      ['Hentikan perdarahan', 'Tekan luka dengan kain bersih.'],
    ],
  },
]

export const cariPanduan = (kategori) => PANDUAN_P3K.find((p) => p.kategori === kategori)

/** Cocokkan teks bebas ("teman saya pingsan") dengan panduan lokal. */
export function cocokkanPanduan(teks) {
  const t = teks.trim().toLowerCase()
  if (!t) return []
  return PANDUAN_P3K.filter((p) => p.judul.toLowerCase().includes(t) || p.kata.some((k) => t.includes(k) || k.includes(t)))
}

/**
 * Pilihan di layar "Apa yang kamu alami?" (desain 05).
 * panduan = kategori di PANDUAN_P3K, atau null bila kondisinya terlalu umum.
 */
export const KONDISI = [
  {
    id: 'sesak_napas',
    judul: 'Sesak Napas / Asma',
    ringkas: 'Sesak napas (asma)',
    detail: 'Sulit menarik napas, mengi, butuh inhaler',
    panduan: 'sesak_napas',
    instruksi: 'Tetap duduk tegak, jangan panik, dan longgarkan pakaian di sekitar leher atau dada. Jangan berpindah dari titik lokasi.',
    bahaya: 'Jika napas semakin berat atau pingsan, segera tekan tombol merah 119 di bawah ini.',
  },
  {
    id: 'alergi_berat',
    judul: 'Reaksi Alergi Berat',
    ringkas: 'Reaksi alergi berat',
    detail: 'Pembengkakan bibir/wajah, anafilaksis, ruam akut',
    panduan: 'alergi_berat',
    instruksi: 'Jauhi pemicunya. Pakai suntikan adrenalin bila kamu punya dari dokter. Berbaring, atau duduk bila sesak.',
    bahaya: 'Jika bibir atau lidah membengkak atau sulit bernapas, segera tekan tombol merah 119 di bawah ini.',
  },
  {
    id: 'gula_darah_rendah',
    judul: 'Gula Darah Rendah / Lemas',
    ringkas: 'Gula darah rendah',
    detail: 'Keringat dingin, gemetar hebat, pandangan kabur',
    panduan: 'gula_darah_rendah',
    instruksi: 'Duduk dan minum atau makan sesuatu yang manis selama kamu masih bisa menelan. Jangan berjalan sendirian.',
    bahaya: 'Jika tidak membaik dalam 15 menit atau hampir pingsan, segera tekan tombol merah 119 di bawah ini.',
  },
  {
    id: 'kejang',
    judul: 'Kejang',
    ringkas: 'Kejang',
    detail: 'Spasme motorik berulang, tidak responsif',
    panduan: 'kejang',
    instruksi: 'Jauhkan benda keras, beri alas lembut di bawah kepala, dan jangan memasukkan apa pun ke mulut korban.',
    bahaya: 'Jika kejang lebih dari 5 menit atau berulang, segera tekan tombol merah 119 di bawah ini.',
  },
  {
    id: 'lainnya',
    judul: 'Lainnya / Cedera Fisik',
    ringkas: 'Cedera fisik',
    detail: 'Luka terbuka, tergelincir, patah tulang, trauma',
    panduan: null,
    instruksi: 'Tekan luka yang berdarah dengan kain bersih. Jangan menggerakkan bagian tubuh yang diduga patah.',
    bahaya: 'Jika perdarahan deras atau korban tidak sadar, segera tekan tombol merah 119 di bawah ini.',
  },
]

export const cariKondisi = (id) => KONDISI.find((k) => k.id === id) ?? KONDISI[0]

export const FASKES_CADANGAN = [
  { nama: 'RSUP Dr. Sardjito', jenis: 'rumah_sakit', latitude: -7.7685, longitude: 110.3735, alamat: 'Jl. Kesehatan No. 1, Sinduadi, Mlati, Sleman' },
  { nama: 'RS Bethesda Yogyakarta', jenis: 'rumah_sakit', latitude: -7.7834, longitude: 110.3779, alamat: 'Jl. Jend. Sudirman No. 70, Kotabaru, Yogyakarta' },
  { nama: 'RS Panti Rapih', jenis: 'rumah_sakit', latitude: -7.7766, longitude: 110.3773, alamat: 'Jl. Cik Di Tiro No. 30, Terban, Yogyakarta' },
  { nama: 'RS PKU Muhammadiyah Yogyakarta', jenis: 'rumah_sakit', latitude: -7.8006, longitude: 110.3626, alamat: 'Jl. KH. Ahmad Dahlan No. 20, Ngupasan, Yogyakarta' },
  { nama: 'RS JIH Yogyakarta', jenis: 'rumah_sakit', latitude: -7.7578, longitude: 110.403, alamat: 'Jl. Ring Road Utara No. 160, Condongcatur, Depok, Sleman' },
  { nama: 'RSUD Sleman', jenis: 'rumah_sakit', latitude: -7.7161, longitude: 110.3517, alamat: 'Jl. Bhayangkara No. 48, Triharjo, Sleman' },
  { nama: 'Puskesmas Ngaglik I', jenis: 'klinik_puskesmas', latitude: -7.7136, longitude: 110.4067, alamat: 'Sardonoharjo, Ngaglik, Sleman (dekat kampus UII)' },
]
