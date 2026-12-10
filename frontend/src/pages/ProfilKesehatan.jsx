import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Plus, X } from 'lucide-react'
import { HalamanDetail } from '../components/Layout.jsx'
import KartuMedis, { dataDibagikan } from '../components/KartuMedis.jsx'
import { KELAS_INPUT, Kolom, LabelSimulasi, Saklar, Tombol } from '../components/ui.jsx'
import { simpanProfil, useSimulasi } from '../services/simulasi'

const GOLONGAN = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
const BAGIKAN = [
  ['golonganDarah', 'Golongan darah'],
  ['alergi', 'Alergi'],
  ['penyakit', 'Penyakit bawaan'],
  ['obatRutin', 'Obat rutin'],
  ['kontak', 'Kontak darurat'],
]

/**
 * Desain 03: Profil kesehatan & privasi (KB-02).
 * "Penyakit bawaan" muncul dua kali di desain (kotak teks dan daftar); yang dipakai daftarnya.
 */
export default function ProfilKesehatan() {
  const navigate = useNavigate()
  const { hash } = useLocation()
  const { profil } = useSimulasi()
  const [form, setForm] = useState(profil)
  const ubah = (kunci) => (e) => setForm({ ...form, [kunci]: e.target.value })

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash])

  function kirim(e) {
    e.preventDefault()
    simpanProfil(form)
    toast.success('Profil tersimpan di browser ini')
    navigate('/profil')
  }

  return (
    <HalamanDetail judul="Profil kesehatan" kembali="/profil">
      <p className="text-lg text-redup">Isi singkat saja. Kamu yang menentukan apa yang boleh dilihat penolong.</p>
      <LabelSimulasi>Data ini hanya tersimpan di browser ini dan belum dibagikan ke siapa pun.</LabelSimulasi>

      <form onSubmit={kirim} className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <Kolom label="Golongan darah" id="golongan">
            <select id="golongan" value={form.golonganDarah} onChange={ubah('golonganDarah')} className={KELAS_INPUT}>
              <option value="">Tidak tahu</option>
              {GOLONGAN.map((g) => <option key={g}>{g}</option>)}
            </select>
          </Kolom>
          <Kolom label="Obat rutin" id="obat" maxLength={100} placeholder="Inhaler" value={form.obatRutin} onChange={ubah('obatRutin')} />
        </div>

        <DaftarTag label="Penyakit bawaan" contoh="Asma" id="penyakit" nilai={form.penyakit} onUbah={(penyakit) => setForm({ ...form, penyakit })} />
        <DaftarTag label="Alergi" contoh="Penisilin" id="alergi" nilai={form.alergi} onUbah={(alergi) => setForm({ ...form, alergi })} />

        <fieldset id="kontak" className="scroll-mt-4">
          <legend className="mb-2 text-lg font-bold">Kontak darurat</legend>
          <div className="grid grid-cols-2 gap-4">
            <Kolom label="Nama" id="kontak-nama" maxLength={60} placeholder="Ibu" required={Boolean(form.kontakNomor)} value={form.kontakNama} onChange={ubah('kontakNama')} />
            <Kolom label="Nomor HP" id="kontak-nomor" type="tel" inputMode="tel" pattern="[0-9+ \-]{8,18}" title="8 sampai 18 angka" placeholder="0812..." required={Boolean(form.kontakNama)} value={form.kontakNomor} onChange={ubah('kontakNomor')} />
          </div>
        </fieldset>

        <section id="bagikan" className="scroll-mt-4 border-t pt-6">
          <h2 className="text-lg font-bold">Boleh dibagikan saat darurat</h2>
          <p className="text-redup">Hanya terlihat oleh penolong yang menerima permintaanmu.</p>
          <div className="mt-3 divide-y">
            {BAGIKAN.map(([kunci, label]) => (
              <Saklar
                key={kunci}
                judul={label}
                tebal={false}
                className="py-3"
                nilai={form.bagikan[kunci]}
                onUbah={(v) => setForm({ ...form, bagikan: { ...form.bagikan, [kunci]: v } })}
              />
            ))}
          </div>
        </section>

        <KartuMedis
          judul="Yang akan dilihat penolong"
          data={dataDibagikan(form)}
          kosong="Belum ada data yang dibagikan. Isi data di atas atau nyalakan izinnya."
        />

        <div>
          <Tombol type="submit" className="w-full">Simpan profil</Tombol>
          <p className="mt-3 text-center text-sm text-redup">Bisa diubah nanti di menu Profil</p>
        </div>
      </form>
    </HalamanDetail>
  )
}

function DaftarTag({ label, id, contoh, nilai, onUbah }) {
  const [teks, setTeks] = useState('')

  function tambah() {
    const baru = teks.trim()
    if (baru && !nilai.some((n) => n.toLowerCase() === baru.toLowerCase())) onUbah([...nilai, baru])
    setTeks('')
  }

  return (
    <div>
      <label htmlFor={id} className="mb-2 block font-semibold">{label}</label>
      {nilai.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-2">
          {nilai.map((n) => (
            <li key={n} className="inline-flex items-center rounded-lg bg-utama-muda pl-3 font-semibold break-all text-utama">
              {n}
              <button type="button" aria-label={`Hapus ${n}`} onClick={() => onUbah(nilai.filter((x) => x !== n))} className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-utama-garis">
                <X size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input
          id={id}
          value={teks}
          maxLength={40}
          placeholder={`Contoh: ${contoh}`}
          onChange={(e) => setTeks(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              tambah()
            }
          }}
          // Teks yang sudah diketik tidak hilang walau "Tambah" lupa ditekan
          onBlur={tambah}
          className={KELAS_INPUT}
        />
        <Tombol gaya="garis" ukuran="sedang" onClick={tambah} aria-label={`Tambah ${label.toLowerCase()}`}>
          <Plus size={18} aria-hidden="true" /> Tambah
        </Tombol>
      </div>
    </div>
  )
}
