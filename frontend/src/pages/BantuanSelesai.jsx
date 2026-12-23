import { Navigate } from 'react-router-dom'
import { CircleCheck, Lock, Star } from 'lucide-react'
import { BarisRingkasan, Catatan, Tombol } from '../components/ui.jsx'
import { cariKondisi } from '../services/fallbackData'
import { formatJam } from '../services/geo'
import { beriNilai, useSesi } from '../services/sesi'

/** Desain 09: bantuan selesai (peminta bantuan). */
export default function BantuanSelesai() {
  const { permintaan } = useSesi()
  if (permintaan?.status !== 'selesai') return <Navigate to="/" replace />

  const adaPenolong = Boolean(permintaan.penolong)
  const respons = adaPenolong ? Math.max(1, Math.round((permintaan.direspons - permintaan.dibuat) / 60000)) : null

  return (
    <div className="space-y-5">
      <div className="pt-4 text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-utama-muda text-utama"><CircleCheck size={36} aria-hidden="true" /></span>
        <h1 className="mt-4 text-2xl font-extrabold">Syukurlah, kamu sudah aman</h1>
        <p className="mt-1 text-redup">Permintaan bantuan sudah ditandai selesai.</p>
      </div>

      <section className="rounded-xl bg-latar p-4">
        <h2 className="mb-1 font-semibold">Ringkasan</h2>
        <dl>
          <BarisRingkasan label="Kondisi">{cariKondisi(permintaan.kondisi).ringkas}</BarisRingkasan>
          <BarisRingkasan label="Penolong">{permintaan.penolong ?? 'Tidak ada'}</BarisRingkasan>
          {respons && <BarisRingkasan label="Waktu respons">{respons === 1 ? 'Kurang dari 2 menit' : `${respons} menit`}</BarisRingkasan>}
          <BarisRingkasan label="Durasi">{formatJam(permintaan.dibuat)} sampai {formatJam(permintaan.selesai)}</BarisRingkasan>
        </dl>
      </section>

      <Catatan ikon={Lock}>Akses penolong ke info kesehatanmu ditutup setelah bantuan selesai.</Catatan>

      {adaPenolong && (
        <fieldset className="text-center">
          <legend className="mx-auto text-redup">Nilai untuk {permintaan.penolong} (opsional, tersimpan di perangkat ini)</legend>
          <div className="mt-1 flex justify-center">
            {[1, 2, 3, 4, 5].map((n) => {
              const nyala = n <= (permintaan.bintang ?? 0)
              return (
                <button key={n} type="button" aria-label={`${n} bintang`} aria-pressed={permintaan.bintang === n} onClick={() => beriNilai(n)} className="grid size-12 place-items-center rounded-xl text-waspada hover:bg-waspada-muda">
                  <Star size={28} aria-hidden="true" fill={nyala ? 'currentColor' : 'none'} />
                </button>
              )
            })}
          </div>
        </fieldset>
      )}

      <Tombol to="/" className="w-full">Kembali ke Beranda</Tombol>
    </div>
  )
}
