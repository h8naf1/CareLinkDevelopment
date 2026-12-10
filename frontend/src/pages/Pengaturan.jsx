import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { BellRing, Square, TriangleAlert, Volume2 } from 'lucide-react'
import { HalamanDetail } from '../components/Layout.jsx'
import { Catatan, LabelSimulasi, Pilihan, Saklar, Tombol } from '../components/ui.jsx'
import { useLokasi } from '../services/lokasi.jsx'
import { simpanPengaturan, useSimulasi } from '../services/simulasi'

/** Desain 19: Pengaturan notifikasi & lokasi. */
export default function Pengaturan() {
  const navigate = useNavigate()
  const { pengaturan } = useSimulasi()
  const { minta } = useLokasi()
  const [form, setForm] = useState(pengaturan)
  const ubah = (kunci) => (nilai) => setForm({ ...form, [kunci]: nilai })

  function simpan() {
    simpanPengaturan(form)
    if (form.izinLokasi && !pengaturan.izinLokasi) minta()
    toast.success('Pengaturan tersimpan di browser ini')
    navigate('/profil')
  }

  return (
    <HalamanDetail judul="Notifikasi & lokasi" kembali="/profil" aksi={<Tombol className="w-full" onClick={simpan}>Simpan pengaturan</Tombol>}>
      <LabelSimulasi>
        Notifikasi penolong belum aktif. Kamu bisa <Link to="/bantu" className="font-semibold underline">mencoba tampilan notifikasi darurat</Link>.
      </LabelSimulasi>

      <Saklar judul="Terima permintaan bantuan" keterangan="Notifikasi saat ada yang butuh bantuan di sekitar" nilai={form.terimaPermintaan} onUbah={ubah('terimaPermintaan')} />
      <div>
        <p className="mb-2 font-semibold">Radius pemberitahuan</p>
        <Pilihan label="Radius pemberitahuan" opsi={[[500, '500 m'], [1000, '1 km'], [2000, '2 km']]} nilai={form.radius} onUbah={ubah('radius')} />
      </div>
      <Saklar judul="Jam tenang" keterangan="22.00 sampai 06.00, notifikasi dibisukan" nilai={form.jamTenang} onUbah={ubah('jamTenang')} />

      <section className="space-y-5 border-t pt-6">
        <h2 className="text-lg font-bold">Lokasi & peta</h2>
        <Saklar judul="Izinkan lokasi" keterangan="Dibutuhkan untuk peta dan faskes terdekat" nilai={form.izinLokasi} onUbah={ubah('izinLokasi')} />
        <Saklar judul="Tampilkan pin saya" keterangan="Tampil sebagai area perkiraan, bukan titik persis" nilai={form.tampilkanPin} onUbah={ubah('tampilkanPin')} />
        {!form.izinLokasi && (
          <Catatan warna="kuning" ikon={TriangleAlert} judul="Peringatan penting">
            Tanpa lokasi, kamu tidak bisa mengirim sinyal SOS maupun menerima permohonan tolong.
          </Catatan>
        )}
      </section>

      <UjiAlarm />
    </HalamanDetail>
  )
}

const DURASI = 5

function UjiAlarm() {
  const [bunyi, setBunyi] = useState(false)
  const audio = useRef(null)

  const berhenti = () => {
    audio.current?.close()
    audio.current = null
    setBunyi(false)
  }
  // Matikan suara saat pindah halaman
  useEffect(() => () => audio.current?.close(), [])

  function mulai() {
    const ctx = new AudioContext()
    const nada = ctx.createOscillator()
    const volume = ctx.createGain()
    volume.gain.value = 0.3
    for (let t = 0; t < DURASI; t += 1) {
      nada.frequency.setValueAtTime(660, ctx.currentTime + t)
      nada.frequency.linearRampToValueAtTime(990, ctx.currentTime + t + 0.5)
      nada.frequency.linearRampToValueAtTime(660, ctx.currentTime + t + 1)
    }
    nada.connect(volume).connect(ctx.destination)
    nada.onended = berhenti
    nada.start()
    nada.stop(ctx.currentTime + DURASI)
    audio.current = ctx
    setBunyi(true)
  }

  return (
    <section className="space-y-4 rounded-2xl bg-darurat-muda p-4">
      <h2 className="flex items-center gap-3 text-lg font-bold">
        <BellRing size={22} aria-hidden="true" className="text-darurat" /> Uji suara alarm darurat
      </h2>
      <p>Pastikan volume media HP cukup keras untuk mendengar sirine CareLink.</p>
      <Tombol gaya="darurat" ukuran="sedang" className="w-full" onClick={bunyi ? berhenti : mulai}>
        {bunyi ? <Square size={18} aria-hidden="true" /> : <Volume2 size={20} aria-hidden="true" />}
        {bunyi ? 'Hentikan alarm' : `Bunyikan alarm tes (${DURASI} detik)`}
      </Tombol>
    </section>
  )
}
