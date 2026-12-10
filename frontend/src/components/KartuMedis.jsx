import { IdCard } from 'lucide-react'
import { BarisRingkasan } from './ui.jsx'

/** Ubah profil kesehatan menjadi baris kartu, hanya data yang diizinkan pemiliknya. */
export function dataDibagikan({ bagikan, golonganDarah, alergi, penyakit, obatRutin, kontakNama, kontakNomor }) {
  return [
    bagikan.golonganDarah && ['Golongan darah', golonganDarah],
    bagikan.alergi && ['Alergi', alergi.join(', ')],
    bagikan.penyakit && ['Penyakit bawaan', penyakit.join(', ')],
    bagikan.obatRutin && ['Obat rutin', obatRutin],
    bagikan.kontak && ['Kontak darurat', [kontakNama, kontakNomor].filter(Boolean).join(', ')],
  ].filter((baris) => baris && baris[1])
}

/** Kartu medis darurat: dipakai penolong (desain 11) dan pratinjau di profil kesehatan. */
export default function KartuMedis({ judul = 'Info kesehatan yang diizinkan', data, kosong, catatan }) {
  return (
    <section className="rounded-2xl border-2 border-utama p-4">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <IdCard size={20} aria-hidden="true" className="text-utama" /> {judul}
      </h2>
      {data.length > 0 ? (
        <dl className="mt-2 divide-y break-words">
          {data.map(([label, isi]) => (
            <BarisRingkasan key={label} label={label}><b>{isi}</b></BarisRingkasan>
          ))}
        </dl>
      ) : (
        <p className="mt-2 text-redup">{kosong}</p>
      )}
      {catatan && <p className="mt-2 text-sm text-redup">{catatan}</p>}
    </section>
  )
}
