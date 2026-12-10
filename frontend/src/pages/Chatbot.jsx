import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Bandage, Bone, Car, ChevronRight, Droplet, Flame, Search, Sparkles, TriangleAlert, UserRound, Waves, Wind, Zap } from 'lucide-react'
import { Catatan, KELAS_INPUT } from '../components/ui.jsx'
import { assistant } from '../services/api'
import { cocokkanPanduan, DISCLAIMER, PANDUAN_P3K } from '../services/fallbackData'

const IKON = {
  sesak_napas: [Wind, 'bg-utama-muda text-utama'],
  alergi_berat: [TriangleAlert, 'bg-waspada-muda text-waspada'],
  gula_darah_rendah: [Droplet, 'bg-lembut text-utama'],
  kejang: [Zap, 'bg-darurat-muda text-darurat'],
  pingsan: [UserRound, 'bg-utama-muda text-utama'],
  perdarahan: [Bandage, 'bg-darurat-muda text-darurat'],
  patah_tulang: [Bone, 'bg-lembut text-utama'],
  luka_bakar: [Flame, 'bg-waspada-muda text-waspada'],
  kecelakaan_lalu_lintas: [Car, 'bg-lembut text-utama'],
}
const JUMLAH_POPULER = 4

/** Desain 13: cari panduan P3K dan tanya AI. */
export default function Chatbot() {
  const [cari, setCari] = useState('')
  const [semua, setSemua] = useState(false)
  const dicari = cari.trim() !== ''
  const topik = dicari ? cocokkanPanduan(cari) : semua ? PANDUAN_P3K : PANDUAN_P3K.slice(0, JUMLAH_POPULER)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Chatbot CareLink AI</h1>

      <div className="relative">
        <Search size={20} aria-hidden="true" className="absolute top-1/2 left-4 -translate-y-1/2 text-redup" />
        <input type="search" aria-label="Cari kondisi" placeholder="Cari kondisi..." value={cari} onChange={(e) => setCari(e.target.value)} className={`${KELAS_INPUT} pl-12`} />
      </div>

      {!dicari && <TanyaAI />}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{dicari ? `Hasil untuk "${cari.trim()}"` : semua ? 'Semua panduan' : 'Topik populer'}</h2>
        {topik.length === 0 && (
          <p className="rounded-xl bg-latar p-4 text-redup">
            Belum ada panduan yang cocok. Coba kata lain, misalnya &quot;pingsan&quot; atau &quot;luka&quot;. Bila darurat, telepon 119.
          </p>
        )}
        <ul className="space-y-2.5">
          {topik.map((p) => {
            const [Ikon, warna] = IKON[p.kategori]
            return (
              <li key={p.kategori}>
                <Link to={`/panduan/${p.kategori}`} className="flex items-center gap-3 rounded-xl border p-3.5 hover:bg-latar">
                  <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${warna}`}><Ikon size={20} aria-hidden="true" /></span>
                  <span className="flex-1">
                    <span className="block font-semibold">{p.judul}</span>
                    <span className="block text-sm text-redup">{p.langkah.length} langkah</span>
                  </span>
                  <ChevronRight size={18} aria-hidden="true" className="text-redup" />
                </Link>
              </li>
            )
          })}
        </ul>
        {!dicari && (
          <button type="button" onClick={() => setSemua(!semua)} className="min-h-11 w-full rounded-xl font-semibold text-utama hover:bg-utama-muda">
            {semua ? 'Tampilkan topik populer saja' : `Lihat semua ${PANDUAN_P3K.length} panduan`}
          </button>
        )}
      </section>

      <Catatan warna="kuning" ikon={TriangleAlert} judul="Peringatan keselamatan">
        Panduan ini untuk pertolongan pertama sebelum petugas medis tiba. Jika korban tidak sadarkan diri, segera hubungi 119.
      </Catatan>
    </div>
  )
}

function TanyaAI() {
  const [tanya, setTanya] = useState('')
  const [memuat, setMemuat] = useState(false)
  const [jawaban, setJawaban] = useState(null)

  async function kirim(e) {
    e.preventDefault()
    const teks = tanya.trim()
    if (!teks || memuat) return
    setMemuat(true)
    setJawaban(null)
    const lokal = cocokkanPanduan(teks)[0]
    try {
      // TODO (Sprint 1): id_permintaan sementara = 1 sampai endpoint permintaan_bantuan tersedia
      const { data } = await assistant.panduan({ id_permintaan: 1, kategori_kondisi: lokal?.kategori ?? 'umum', deskripsi: teks })
      if (data.data.sumber === 'ai') setJawaban({ ai: true, judul: 'Jawaban AI', langkah: data.data.langkah })
      else setJawaban({ lokal, judul: data.data.judul, langkah: data.data.langkah })
    } catch {
      setJawaban({ lokal, gagal: true })
    } finally {
      setMemuat(false)
    }
  }

  return (
    <section className="rounded-2xl border border-utama-garis bg-utama-muda p-4">
      <h2 className="flex items-center gap-2 font-semibold text-utama">
        <Sparkles size={20} aria-hidden="true" /> Tanya panduan AI
      </h2>
      <form onSubmit={kirim} className="mt-3 flex gap-2">
        <input aria-label="Ceritakan kondisi korban" placeholder="Contoh: teman saya pingsan" maxLength={500} value={tanya} onChange={(e) => setTanya(e.target.value)} className={KELAS_INPUT} />
        <button type="submit" aria-label="Kirim pertanyaan" disabled={memuat || !tanya.trim()} className="grid size-12 shrink-0 place-items-center rounded-xl bg-utama text-white hover:bg-utama-tua disabled:opacity-60">
          <ArrowRight size={22} aria-hidden="true" />
        </button>
      </form>
      <p className="mt-2 text-sm text-redup">Hanya P3K dasar. Bukan diagnosis medis.</p>

      <div aria-live="polite">
        {memuat && <p className="mt-3 flex items-center gap-2 text-sm"><Waves size={18} aria-hidden="true" /> Menyiapkan panduan</p>}
        {jawaban && <Jawaban {...jawaban} />}
      </div>
    </section>
  )
}

function Jawaban({ ai, lokal, gagal, judul, langkah }) {
  return (
    <div className="mt-3 rounded-xl bg-white p-4">
      {!ai && (
        <p className="mb-2 text-sm text-redup">
          {gagal ? 'Layanan panduan tidak bisa dihubungi.' : 'AI sedang tidak aktif.'} Ini panduan tersimpan CareLink.
        </p>
      )}
      <h3 className="font-semibold">{lokal?.judul ?? judul ?? 'Segera telepon 119'}</h3>
      {lokal ? (
        <ol className="mt-2 list-decimal space-y-1.5 pl-5">{lokal.langkah.map(([j, isi]) => <li key={j}>{isi}</li>)}</ol>
      ) : (
        langkah && <ol className="mt-2 list-decimal space-y-1.5 pl-5">{langkah.map((l) => <li key={l}>{l.replace(/^\d+[.)]\s*/, '')}</li>)}</ol>
      )}
      {lokal && <Link to={`/panduan/${lokal.kategori}`} className="mt-2 inline-flex min-h-11 items-center font-semibold text-utama underline">Buka panduan lengkap</Link>}
      <p className="mt-2 text-sm text-redup">{DISCLAIMER}</p>
    </div>
  )
}
