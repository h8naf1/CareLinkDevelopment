import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff, FlaskConical, Phone } from 'lucide-react'
import { NOMOR_DARURAT } from '../services/fallbackData'

/** Komponen dasar dari desain Figma. Tinggi minimal 44px agar mudah disentuh. */

const GAYA = {
  utama: 'bg-utama text-white hover:bg-utama-tua',
  darurat: 'bg-darurat text-white hover:bg-darurat-tua',
  garis: 'border bg-white text-tinta hover:bg-latar',
  garisDarurat: 'border-2 border-darurat bg-white text-darurat hover:bg-darurat-muda',
}
const UKURAN = { besar: 'min-h-14 px-5 text-lg', sedang: 'min-h-12 px-4 text-base', kecil: 'min-h-11 px-3 text-sm' }

const kelasTombol = (gaya, ukuran, className) =>
  `inline-flex items-center justify-center gap-2 rounded-xl text-center font-semibold transition-transform active:scale-[0.98] disabled:opacity-60 disabled:active:scale-100 ${GAYA[gaya]} ${UKURAN[ukuran]} ${className}`

/** Tombol aksi (<button>), atau tautan bila `to` / `href` diisi. */
export function Tombol({ gaya = 'utama', ukuran = 'besar', className = '', to, href, children, ...props }) {
  const kelas = kelasTombol(gaya, ukuran, className)
  if (to) return <Link to={to} className={kelas} {...props}>{children}</Link>
  if (href) return <a href={href} className={kelas} {...props}>{children}</a>
  return <button type="button" className={kelas} {...props}>{children}</button>
}

/** Telepon 119: tidak bergantung pada backend. */
export function Tombol119({ gaya = 'darurat', ringkas = false, ...props }) {
  return (
    <Tombol gaya={gaya} href={`tel:${NOMOR_DARURAT}`} aria-label={`Telepon ${NOMOR_DARURAT}`} {...props}>
      <Phone size={ringkas ? 16 : 20} aria-hidden="true" />
      {ringkas ? NOMOR_DARURAT : `Telepon ${NOMOR_DARURAT}`}
    </Tombol>
  )
}

export const KELAS_INPUT = 'min-h-12 w-full rounded-xl border bg-white px-4 text-base text-tinta aria-invalid:border-darurat'

export function Kolom({ label, id, error, bantuan, children, ...props }) {
  const idPesan = error || bantuan ? `${id}-pesan` : undefined
  return (
    <div>
      <label htmlFor={id} className="mb-2 block font-semibold">{label}</label>
      {children ?? <input id={id} aria-invalid={Boolean(error)} aria-describedby={idPesan} className={KELAS_INPUT} {...props} />}
      {idPesan && (
        <p id={idPesan} className={`mt-1.5 text-sm ${error ? 'text-darurat' : 'text-redup'}`}>{error || bantuan}</p>
      )}
    </div>
  )
}

export function KolomSandi({ label = 'Kata sandi', id, error, bantuan, ...props }) {
  const [terlihat, setTerlihat] = useState(false)
  const Ikon = terlihat ? EyeOff : Eye
  return (
    <Kolom label={label} id={id} error={error} bantuan={bantuan}>
      <div className="relative">
        <input
          id={id}
          type={terlihat ? 'text' : 'password'}
          aria-invalid={Boolean(error)}
          aria-describedby={error || bantuan ? `${id}-pesan` : undefined}
          className={`${KELAS_INPUT} pr-13`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setTerlihat(!terlihat)}
          aria-label={terlihat ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-xl text-redup hover:text-tinta"
        >
          <Ikon size={20} aria-hidden="true" />
        </button>
      </div>
    </Kolom>
  )
}

/** Saklar on/off. Seluruh baris bisa disentuh. */
export function Saklar({ judul, keterangan, nilai, onUbah, tebal = true, className = '', ...props }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={nilai}
      onClick={() => onUbah(!nilai)}
      className={`flex min-h-11 w-full items-center justify-between gap-4 rounded-lg text-left ${className}`}
      {...props}
    >
      <span>
        <span className={`block ${tebal ? 'font-semibold' : ''}`}>{judul}</span>
        {keterangan && <span className="block text-sm text-redup">{keterangan}</span>}
      </span>
      <span aria-hidden="true" className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${nilai ? 'bg-utama' : 'bg-slate-400'}`}>
        <span className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white transition-transform ${nilai ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  )
}

/** Kelompok pilihan tunggal (filter faskes, radius). */
export function Pilihan({ label, opsi, nilai, onUbah }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {opsi.map(([id, teks]) => (
        <button
          key={id}
          type="button"
          aria-pressed={nilai === id}
          onClick={() => onUbah(id)}
          className={`min-h-11 rounded-full border px-3 text-sm font-semibold ${nilai === id ? 'border-utama bg-utama text-white' : 'bg-white text-tinta hover:bg-latar'}`}
        >
          {teks}
        </button>
      ))}
    </div>
  )
}

const WARNA_CATATAN = {
  hijau: 'bg-utama-muda text-utama',
  kuning: 'border border-waspada-garis bg-waspada-muda text-tinta',
  merah: 'border border-darurat-garis bg-darurat-muda text-darurat-tua',
}
const WARNA_IKON = { hijau: 'text-utama', kuning: 'text-waspada', merah: 'text-darurat' }

export function Catatan({ warna = 'hijau', ikon: Ikon, judul, children, className = '' }) {
  return (
    <div className={`flex gap-3 rounded-xl p-4 text-sm ${WARNA_CATATAN[warna]} ${className}`}>
      {Ikon && <Ikon size={20} aria-hidden="true" className={`shrink-0 ${WARNA_IKON[warna]}`} />}
      <div>
        {judul && <p className="text-base font-semibold">{judul}</p>}
        {children}
      </div>
    </div>
  )
}

/**
 * Penanda wajib untuk fitur yang belum tersambung ke server.
 * `onLanjut` menampilkan tombol untuk memajukan tahap simulasi secara manual.
 */
export function LabelSimulasi({ children, lanjut, onLanjut }) {
  return (
    <div className="rounded-xl border-2 border-dashed border-waspada bg-waspada-muda p-3 text-sm text-tinta" role="note">
      <p className="flex gap-2">
        <FlaskConical size={18} aria-hidden="true" className="shrink-0 text-waspada" />
        <span><b>Simulasi.</b> {children}</span>
      </p>
      {onLanjut && (
        <Tombol gaya="garis" ukuran="kecil" className="mt-3 w-full" onClick={onLanjut}>{lanjut}</Tombol>
      )}
    </div>
  )
}

export function BarisRingkasan({ label, children }) {
  return (
    <div className="flex justify-between gap-4 py-1.5">
      <dt className="text-redup">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  )
}

/** Dialog bawaan browser: fokus terkunci di dalam dan bisa ditutup dengan Escape. */
export function Dialog({ buka, onTutup, judul, children }) {
  const ref = useRef(null)
  useEffect(() => {
    if (buka) ref.current?.showModal()
    else ref.current?.close()
  }, [buka])
  return (
    <dialog ref={ref} onClose={onTutup} aria-labelledby="judul-dialog" className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl p-5 text-tinta">
      <h2 id="judul-dialog" className="text-xl font-bold">{judul}</h2>
      {children}
    </dialog>
  )
}
