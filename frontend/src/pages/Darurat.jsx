import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bandage, Droplet, Lock, TriangleAlert, Wind, Zap } from 'lucide-react'
import { HalamanDetail } from '../components/Layout.jsx'
import { Catatan, Kolom, LabelSimulasi, Tombol, Tombol119 } from '../components/ui.jsx'
import { KONDISI } from '../services/fallbackData'
import { buatPermintaan, ubahPermintaan, useSimulasi } from '../services/simulasi'

const IKON = { sesak_napas: Wind, alergi_berat: TriangleAlert, gula_darah_rendah: Droplet, kejang: Zap, lainnya: Bandage }

/**
 * Desain 05: pilih kondisi darurat (KB-03).
 * TODO (Sprint 1, Aufaa & Dzakki): kirim permintaan ke core-service sesuai kontrak REST API.
 */
export default function Darurat() {
  const navigate = useNavigate()
  const { permintaan } = useSimulasi()
  // Permintaan masih berjalan -> halaman ini dipakai untuk memperbarui kondisinya (tombol "Perbarui")
  const aktif = permintaan?.status === 'mencari' || permintaan?.status === 'menuju' ? permintaan : null
  const [kondisi, setKondisi] = useState(aktif?.kondisi ?? KONDISI[0].id)
  const [catatan, setCatatan] = useState(aktif?.catatan ?? '')

  function kirim(e) {
    e.preventDefault()
    const isi = { kondisi, catatan: catatan.trim() }
    if (aktif) ubahPermintaan(isi)
    else buatPermintaan(isi)
    navigate('/darurat/status', { replace: true })
  }

  return (
    <HalamanDetail judul={aktif ? 'Perbarui kondisi' : 'Minta bantuan'} kanan={<Tombol119 ringkas gaya="garisDarurat" ukuran="kecil" />}>
      <LabelSimulasi>Belum ada penolong yang akan diberi tahu. Darurat sungguhan? Langsung telepon 119.</LabelSimulasi>

      <form onSubmit={kirim} className="space-y-6">
        <fieldset>
          <legend className="text-2xl font-bold">Apa yang kamu alami?</legend>
          <p className="mt-1 text-redup">Pilih kondisi utama agar relawan siap membantu.</p>
          <div className="mt-4 space-y-3">
            {KONDISI.map((k) => {
              const Ikon = IKON[k.id]
              return (
                <label key={k.id} className="group flex cursor-pointer items-center gap-4 rounded-2xl border-2 p-4 hover:bg-latar has-checked:border-utama has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-utama">
                  <input type="radio" name="kondisi" value={k.id} checked={kondisi === k.id} onChange={() => setKondisi(k.id)} className="sr-only" />
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-lembut group-has-checked:bg-utama group-has-checked:text-white">
                    <Ikon size={24} aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-lg font-semibold">{k.judul}</span>
                    <span className="block text-sm text-redup">{k.detail}</span>
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>

        <Kolom label="Catatan singkat (opsional)" id="catatan" maxLength={140} placeholder="Di depan perpustakaan, lantai 1" value={catatan} onChange={(e) => setCatatan(e.target.value)} />
        <Catatan ikon={Lock}>Penolong hanya melihat lokasi & info kesehatan yang kamu izinkan.</Catatan>

        <div className="space-y-3">
          <Tombol type="submit" gaya="darurat" className="w-full">{aktif ? 'Simpan perubahan' : 'Aktifkan status bantuan'}</Tombol>
          <Tombol119 gaya="garisDarurat" className="w-full" />
        </div>
      </form>
    </HalamanDetail>
  )
}
