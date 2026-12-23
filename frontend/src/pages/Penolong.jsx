import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Heart, HandHeart, Lock, Phone, RefreshCw, SquarePlus, Timer } from 'lucide-react'
import { HalamanDetail } from '../components/Layout.jsx'
import KartuMedis from '../components/KartuMedis.jsx'
import MapRadar, { LabelPeta, linkGoogleMaps } from '../components/MapRadar.jsx'
import { BarisRingkasan, Catatan, Tombol, Tombol119 } from '../components/ui.jsx'
import { pesanError } from '../services/api'
import { cariKondisi, cariPanduan } from '../services/fallbackData'
import { useFaskes } from '../services/faskes'
import { formatJam, formatJarak, jarakKm, menitJalan } from '../services/geo'
import { useLokasi } from '../services/lokasi.jsx'
import { kirimPosisiPenolong, lupakanBantuan, mulaiMembantu, muatSekitar, sampaiDiLokasi, selesaiMembantu, useSesi } from '../services/sesi'

const WAKTU_JAWAB = 60 // detik
const KIRIM_POSISI_MS = 15000

/**
 * Desain 10: notifikasi darurat untuk penolong.
 * Daftar diambil dari GET /api/permintaan/sekitar, lalu bertambah lewat Reverb (.permintaan.dibuat).
 * ?id=... memilih permintaan tertentu (dari notifikasi).
 */
export function NotifikasiDarurat() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { akun, siap, sekitar, pengaturan, bantuan } = useSesi()
  const { pusat, status } = useLokasi(true)
  const [memuat, setMemuat] = useState(true)
  const [mengirim, setMengirim] = useState(false)
  const [sisa, setSisa] = useState(WAKTU_JAWAB)

  const radius = pengaturan.radius
  const muatUlang = () => {
    if (!akun) return
    setMemuat(true)
    muatSekitar(pusat, radius)
      .catch((error) => toast.error(pesanError(error)))
      .finally(() => setMemuat(false))
  }
  // Muat ulang saat lokasi atau radius berubah
  useEffect(muatUlang, [akun, pusat, radius]) // eslint-disable-line react-hooks/exhaustive-deps

  const dipilih = Number(params.get('id'))
  const target = sekitar.find((p) => p.id === dipilih) ?? [...sekitar].sort((a, b) => jarakKm(pusat, a) - jarakKm(pusat, b))[0]
  const habis = sisa === 0

  useEffect(() => setSisa(WAKTU_JAWAB), [target?.id])
  useEffect(() => {
    if (habis || !target) return undefined
    const t = setTimeout(() => setSisa(sisa - 1), 1000)
    return () => clearTimeout(t)
  }, [sisa, habis, target])

  const penanda = useMemo(() => (target ? [{ id: 'korban', lat: target.lat, lng: target.lng, label: 'Lokasi korban', jenis: 'korban', tampilLabel: true }] : []), [target])

  if (siap && !akun) return <Navigate to="/login" replace />
  if (bantuan && (bantuan.status === 'menuju' || bantuan.status === 'sampai')) return <Navigate to="/bantu/aktif" replace />

  async function terima() {
    if (status !== 'aktif') {
      toast.error('Aktifkan lokasi supaya korban tahu posisimu.')
      return
    }
    setMengirim(true)
    try {
      await mulaiMembantu(target, pusat)
      navigate('/bantu/aktif', { replace: true })
    } catch (error) {
      toast.error(pesanError(error))
      muatUlang()
    } finally {
      setMengirim(false)
    }
  }

  if (!target) {
    return (
      <HalamanDetail judul="Permintaan di sekitar">
        <div className="space-y-4 rounded-xl bg-latar p-6 text-center">
          <p className="text-redup" role="status">
            {memuat ? 'Mencari permintaan bantuan di sekitarmu' : `Tidak ada yang butuh bantuan dalam radius ${formatJarak(radius / 1000)}.`}
          </p>
          <Tombol gaya="garis" ukuran="sedang" onClick={muatUlang} disabled={memuat}><RefreshCw size={18} aria-hidden="true" /> Muat ulang</Tombol>
        </div>
        <Catatan ikon={Lock}>Selama CareLink terbuka, permintaan baru di sekitarmu muncul otomatis. Radius bisa diubah di Profil, Notifikasi & lokasi.</Catatan>
        <Tombol gaya="garis" to="/" className="w-full">Kembali ke Beranda</Tombol>
      </HalamanDetail>
    )
  }

  const kondisi = cariKondisi(target.kondisi)
  const km = jarakKm(pusat, target)

  return (
    <HalamanDetail
      judul="Notifikasi darurat"
      aksi={
        <div className="space-y-3">
          {habis ? (
            <Tombol className="w-full" onClick={() => setSisa(WAKTU_JAWAB)}>Tampilkan lagi</Tombol>
          ) : (
            <Tombol className="w-full" disabled={mengirim} onClick={terima}><HandHeart size={22} aria-hidden="true" /> {mengirim ? 'Mengirim' : 'Saya akan membantu'}</Tombol>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Tombol gaya="garis" ukuran="sedang" to="/">Tidak dapat bantu</Tombol>
            <Tombol119 ukuran="sedang" />
          </div>
        </div>
      }
    >
      <section className="rounded-2xl bg-darurat-muda p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-bold text-darurat-tua">Panggilan darurat terdekat</p>
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-semibold tabular-nums">
            <Timer size={16} aria-hidden="true" className="text-darurat" />
            <span className="sr-only">Sisa waktu menjawab</span> 00:{String(sisa).padStart(2, '0')}
          </p>
        </div>
        <h2 className="mt-2 text-xl font-bold">Ada yang butuh bantuan {formatJarak(km)} darimu</h2>
        <p className="mt-1 text-redup" role="status">
          {habis ? 'Waktu menjawab habis. Penolong lain mungkin sudah merespons.' : 'Jawab secepatnya supaya korban tahu ada yang datang.'}
        </p>
      </section>

      <MapRadar pusat={pusat} penanda={penanda} muat="penanda" labelPusat="Kamu" className="h-[clamp(220px,36dvh,260px)]">
        <LabelPeta>{formatJarak(km)} • jalan kaki {menitJalan(km)} menit</LabelPeta>
      </MapRadar>

      <section>
        <h2 className="text-lg font-bold">Permintaan bantuan</h2>
        <dl className="mt-1 divide-y">
          <BarisRingkasan label="Kondisi"><b className="text-darurat-tua">{kondisi.ringkas}</b></BarisRingkasan>
          {target.dibuat && <BarisRingkasan label="Dikirim">{formatJam(target.dibuat)}</BarisRingkasan>}
          {sekitar.length > 1 && <BarisRingkasan label="Permintaan lain">{sekitar.length - 1} di sekitarmu</BarisRingkasan>}
        </dl>
      </section>

      <Catatan ikon={Lock}>Nama, catatan, dan info kesehatan korban terlihat setelah kamu menerima.</Catatan>
    </HalamanDetail>
  )
}

/** Desain 11: layar penolong saat membantu. Posisi penolong dikirim berkala ke korban. */
export function Membantu() {
  const navigate = useNavigate()
  const { siap, bantuan } = useSesi()
  const { pusat } = useLokasi(true)
  const { daftar } = useFaskes(pusat)
  const [memproses, setMemproses] = useState(false)

  const korbanLat = bantuan?.lat
  const korbanLng = bantuan?.lng
  const posisiKorban = useMemo(() => ({ lat: korbanLat, lng: korbanLng }), [korbanLat, korbanLng])
  const namaKorban = bantuan?.korban?.nama ?? 'Korban'
  const penanda = useMemo(() => [{ id: 'korban', ...posisiKorban, label: namaKorban, jenis: 'korban', tampilLabel: true }], [posisiKorban, namaKorban])
  const rute = useMemo(() => [[pusat.lat, pusat.lng], [posisiKorban.lat, posisiKorban.lng]], [pusat, posisiKorban])
  const menuju = bantuan?.status === 'menuju'

  // Kirim posisi terbaru selama menuju lokasi, supaya peta korban ikut bergerak
  useEffect(() => {
    if (!menuju || !navigator.geolocation) return undefined
    let terakhir = 0
    const id = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (Date.now() - terakhir < KIRIM_POSISI_MS) return
        terakhir = Date.now()
        kirimPosisiPenolong({ lat: coords.latitude, lng: coords.longitude }).catch(() => {})
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 10000 },
    )
    return () => navigator.geolocation.clearWatch(id)
  }, [menuju])

  if (bantuan?.status === 'selesai') return <Navigate to="/bantu/selesai" replace />
  if (!bantuan) return siap ? <Navigate to="/bantu" replace /> : <p className="p-6 text-center text-redup">Memuat</p>

  if (bantuan.status === 'dibatalkan') {
    return (
      <HalamanDetail judul="Permintaan dibatalkan">
        <Catatan warna="kuning" ikon={Lock}>Peminta bantuan membatalkan permintaannya. Terima kasih sudah bersedia membantu.</Catatan>
        <Tombol className="w-full" onClick={() => { lupakanBantuan(); navigate('/', { replace: true }) }}>Kembali ke Beranda</Tombol>
      </HalamanDetail>
    )
  }

  async function jalankan(aksi) {
    setMemproses(true)
    try {
      await aksi()
    } catch (error) {
      toast.error(pesanError(error))
    } finally {
      setMemproses(false)
    }
  }

  const sampai = bantuan.status === 'sampai'
  const kondisi = cariKondisi(bantuan.kondisi)
  const panduan = kondisi.panduan ? cariPanduan(kondisi.panduan) : null
  const km = jarakKm(pusat, posisiKorban)

  return (
    <HalamanDetail
      judul={`Membantu ${namaKorban}`}
      kanan={<span className="rounded-full bg-utama-muda px-3 py-1 text-sm font-semibold whitespace-nowrap text-utama">{sampai ? 'Di lokasi' : 'Menuju lokasi'}</span>}
      aksi={
        <div className="space-y-3">
          {sampai && <Tombol className="w-full" disabled={memproses} onClick={() => jalankan(selesaiMembantu)}>Korban sudah aman, selesaikan</Tombol>}
          <div className="grid grid-cols-2 gap-3">
            <Tombol119 gaya="garisDarurat" />
            <Tombol onClick={() => jalankan(sampaiDiLokasi)} disabled={sampai || memproses}>{sampai ? 'Sudah di lokasi' : 'Sudah sampai'}</Tombol>
          </div>
        </div>
      }
    >
      <MapRadar pusat={pusat} penanda={penanda} rute={rute} muat="penanda" labelPusat="Kamu" className="h-[clamp(220px,32dvh,240px)]">
        <LabelPeta>{formatJarak(km)} • jalan kaki {menitJalan(km)} menit</LabelPeta>
      </MapRadar>

      <div className="grid grid-cols-2 gap-3">
        <Tombol gaya="garis" ukuran="sedang" href={linkGoogleMaps(posisiKorban.lat, posisiKorban.lng)} target="_blank" rel="noreferrer">Buka rute</Tombol>
        {bantuan.korban?.noTelepon
          ? <Tombol gaya="garis" ukuran="sedang" href={`tel:${bantuan.korban.noTelepon}`}><Phone size={18} aria-hidden="true" /> Telepon korban</Tombol>
          : <span />}
      </div>

      <section className="rounded-2xl border p-4">
        <dl className="divide-y">
          <BarisRingkasan label="Kondisi"><b className="text-darurat-tua">{kondisi.ringkas}</b></BarisRingkasan>
          {bantuan.catatan && <BarisRingkasan label="Catatan">{bantuan.catatan}</BarisRingkasan>}
        </dl>
      </section>

      <KartuMedis data={bantuan.korban?.info ?? []} kosong="Korban tidak membagikan info kesehatan." catatan="Akses berakhir saat bantuan selesai." />

      {panduan && (
        <section className="rounded-2xl border p-4">
          <h2 className="text-lg font-semibold">Panduan awal: {panduan.judul.toLowerCase()}</h2>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5">{panduan.langkah.map(([j, isi]) => <li key={j}>{isi}</li>)}</ol>
          <p className="mt-3 text-sm text-darurat-tua"><b>Telepon 119 jika:</b> {panduan.telepon119}</p>
          <p className="mt-1 text-sm text-redup">Bukan diagnosis medis. Ikuti arahan petugas kesehatan.</p>
        </section>
      )}

      {daftar.length > 0 && (
        <section className="rounded-2xl border p-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><SquarePlus size={20} aria-hidden="true" className="text-utama" /> Fasilitas kesehatan terdekat</h2>
          <ul className="mt-1 divide-y">
            {daftar.slice(0, 2).map((f) => (
              <li key={f.id}>
                <Link to={`/faskes/${f.id}`} className="flex min-h-12 items-center justify-between gap-3 hover:underline">
                  <span className="font-medium">{f.nama}</span>
                  <span className="shrink-0 text-redup">{formatJarak(f.km)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </HalamanDetail>
  )
}

/** Desain 12: bantuan selesai (penolong). */
export function TerimaKasih() {
  const { bantuan } = useSesi()
  if (bantuan?.status !== 'selesai') return <Navigate to="/bantu" replace />

  return (
    <HalamanDetail judul="Bantuan selesai">
      <div className="pt-4 text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-darurat-muda text-darurat"><Heart size={32} fill="currentColor" aria-hidden="true" /></span>
        <h2 className="mt-4 text-2xl font-extrabold">Terima kasih sudah membantu!</h2>
        <p className="mt-1 text-redup">Bantuan untuk {bantuan.korban?.nama ?? 'korban'} sudah ditandai selesai.</p>
      </div>

      <section className="rounded-2xl border p-4">
        <h2 className="mb-1 font-semibold">Ringkasan</h2>
        <dl>
          <BarisRingkasan label="Kondisi">{cariKondisi(bantuan.kondisi).ringkas}</BarisRingkasan>
          {bantuan.tiba && <BarisRingkasan label="Tiba">{formatJam(bantuan.tiba)}</BarisRingkasan>}
          <BarisRingkasan label="Selesai">{formatJam(bantuan.selesai)}</BarisRingkasan>
        </dl>
      </section>

      <Catatan ikon={Lock}>Akses ke info kesehatan korban ditutup setelah bantuan selesai.</Catatan>
      <Tombol to="/" className="w-full">Kembali ke Beranda</Tombol>
    </HalamanDetail>
  )
}
