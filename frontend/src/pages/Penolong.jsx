import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Heart, HandHeart, Lock, SquarePlus, Timer } from 'lucide-react'
import { HalamanDetail } from '../components/Layout.jsx'
import KartuMedis from '../components/KartuMedis.jsx'
import MapRadar, { LabelPeta } from '../components/MapRadar.jsx'
import { BarisRingkasan, Catatan, LabelSimulasi, Tombol, Tombol119 } from '../components/ui.jsx'
import { cariKondisi, cariPanduan } from '../services/fallbackData'
import { useFaskes } from '../services/faskes'
import { formatJam, formatJarak, geser, jarakKm, menitJalan } from '../services/geo'
import { useLokasi } from '../services/lokasi.jsx'
import { KORBAN_CONTOH, mulaiMembantu, sampaiDiLokasi, selesaiMembantu, useSimulasi } from '../services/simulasi'

const WAKTU_JAWAB = 60 // detik
const kondisi = cariKondisi(KORBAN_CONTOH.kondisi)

function useKorban() {
  const { pusat } = useLokasi(true)
  return useMemo(() => {
    const posisi = geser(pusat, 200, 220)
    return { pusat, posisi, km: jarakKm(pusat, posisi) }
  }, [pusat])
}

/** Desain 10: notifikasi darurat untuk penolong. */
export function NotifikasiDarurat() {
  const navigate = useNavigate()
  const { pusat, posisi, km } = useKorban()
  const [sisa, setSisa] = useState(WAKTU_JAWAB)
  const habis = sisa === 0

  useEffect(() => {
    if (habis) return undefined
    const t = setTimeout(() => setSisa(sisa - 1), 1000)
    return () => clearTimeout(t)
  }, [sisa, habis])

  const penanda = useMemo(() => [{ id: 'korban', ...posisi, label: 'Perkiraan titik', jenis: 'korban', tampilLabel: true }], [posisi])

  function terima() {
    mulaiMembantu()
    navigate('/bantu/aktif', { replace: true })
  }

  return (
    <HalamanDetail
      judul="Notifikasi darurat"
      aksi={
        <div className="space-y-3">
          {habis ? (
            <Tombol className="w-full" onClick={() => setSisa(WAKTU_JAWAB)}>Ulangi simulasi</Tombol>
          ) : (
            <Tombol className="w-full" onClick={terima}><HandHeart size={22} aria-hidden="true" /> Saya akan membantu</Tombol>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Tombol gaya="garis" ukuran="sedang" to="/">Tidak dapat bantu</Tombol>
            <Tombol119 ukuran="sedang" />
          </div>
        </div>
      }
    >
      <LabelSimulasi>Ini contoh notifikasi. Tidak ada korban sungguhan.</LabelSimulasi>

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
          {habis ? 'Waktu menjawab habis. Panggilan dialihkan ke penolong lain.' : 'Jawab secepatnya supaya korban tahu ada yang datang.'}
        </p>
      </section>

      <MapRadar pusat={pusat} penanda={penanda} muat="penanda" labelPusat="Kamu" className="h-[clamp(220px,36dvh,260px)]">
        <LabelPeta>{formatJarak(km)} • jalan kaki {menitJalan(km)} menit</LabelPeta>
      </MapRadar>

      <section>
        <h2 className="text-lg font-bold">Permintaan bantuan</h2>
        <dl className="mt-1 divide-y">
          <BarisRingkasan label="Kondisi"><b className="text-darurat-tua">{kondisi.ringkas}</b></BarisRingkasan>
          <BarisRingkasan label="Catatan">{KORBAN_CONTOH.catatan}</BarisRingkasan>
        </dl>
      </section>

      <Catatan ikon={Lock}>Info kesehatan dan lokasi tepat terlihat setelah kamu menerima.</Catatan>
    </HalamanDetail>
  )
}

/** Desain 11: layar penolong saat membantu. */
export function Membantu() {
  const { bantuan } = useSimulasi()
  const { pusat, posisi, km } = useKorban()
  const { daftar } = useFaskes(pusat)
  const penanda = useMemo(() => [{ id: 'korban', ...posisi, label: KORBAN_CONTOH.nama, jenis: 'korban', tampilLabel: true }], [posisi])
  const rute = useMemo(() => [[pusat.lat, pusat.lng], [posisi.lat, posisi.lng]], [pusat, posisi])

  if (bantuan?.status === 'selesai') return <Navigate to="/bantu/selesai" replace />
  if (!bantuan) return <Navigate to="/bantu" replace />

  const sampai = bantuan.status === 'sampai'
  const panduan = cariPanduan(kondisi.panduan)

  return (
    <HalamanDetail
      judul="Membantu Rina"
      kanan={<span className="rounded-full bg-utama-muda px-3 py-1 text-sm font-semibold whitespace-nowrap text-utama">{sampai ? 'Di lokasi' : 'Menuju lokasi'}</span>}
      aksi={
        <div className="grid grid-cols-2 gap-3">
          <Tombol119 gaya="garisDarurat" />
          <Tombol onClick={sampaiDiLokasi} disabled={sampai}>{sampai ? 'Sudah di lokasi' : 'Sudah sampai'}</Tombol>
        </div>
      }
    >
      <LabelSimulasi lanjut="Lanjutkan simulasi: korban menandai aman" onLanjut={sampai ? selesaiMembantu : undefined}>
        {sampai ? 'Menunggu korban menandai dirinya aman.' : 'Korban, lokasi, dan info kesehatan di halaman ini hanya contoh.'}
      </LabelSimulasi>

      <MapRadar pusat={pusat} penanda={penanda} rute={rute} muat="penanda" labelPusat="Kamu" className="h-[clamp(220px,32dvh,240px)]">
        <LabelPeta>{formatJarak(km)} • jalan kaki {menitJalan(km)} menit</LabelPeta>
      </MapRadar>

      <KartuMedis data={KORBAN_CONTOH.info} catatan="Akses berakhir saat bantuan selesai." />

      <section className="rounded-2xl border p-4">
        <h2 className="text-lg font-semibold">Panduan awal: {panduan.judul.toLowerCase()}</h2>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5">{panduan.langkah.map(([j, isi]) => <li key={j}>{isi}</li>)}</ol>
        <p className="mt-3 text-sm text-darurat-tua"><b>Telepon 119 jika:</b> {panduan.telepon119}</p>
        <p className="mt-1 text-sm text-redup">Bukan diagnosis medis. Ikuti arahan petugas kesehatan.</p>
      </section>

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
  const { bantuan } = useSimulasi()
  if (bantuan?.status !== 'selesai') return <Navigate to="/bantu" replace />

  return (
    <HalamanDetail judul="Bantuan selesai">
      <div className="pt-4 text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-darurat-muda text-darurat"><Heart size={32} fill="currentColor" aria-hidden="true" /></span>
        <h2 className="mt-4 text-2xl font-extrabold">Terima kasih sudah membantu!</h2>
        <p className="mt-1 text-redup">{KORBAN_CONTOH.nama} menandai bantuan selesai dan sudah aman.</p>
      </div>

      <LabelSimulasi>Penilaian dan ucapan dari korban muncul di sini setelah server siap.</LabelSimulasi>

      <section className="rounded-2xl border p-4">
        <h2 className="mb-1 font-semibold">Ringkasan</h2>
        <dl>
          <BarisRingkasan label="Kondisi">{cariKondisi(bantuan.kondisi).ringkas}</BarisRingkasan>
          <BarisRingkasan label="Tiba">{formatJam(bantuan.tiba)}</BarisRingkasan>
          <BarisRingkasan label="Selesai">{formatJam(bantuan.selesai)}</BarisRingkasan>
        </dl>
      </section>

      <Catatan ikon={Lock}>Akses ke info kesehatan korban ditutup setelah bantuan selesai.</Catatan>
      <Tombol to="/" className="w-full">Kembali ke Beranda</Tombol>
    </HalamanDetail>
  )
}
