import { useParams } from 'react-router-dom'
import { TriangleAlert } from 'lucide-react'
import { HalamanDetail } from '../components/Layout.jsx'
import { Catatan, Tombol, Tombol119 } from '../components/ui.jsx'
import { cariPanduan } from '../services/fallbackData'

/** Desain 14: langkah P3K. Statis, tidak memanggil API. */
export default function DetailPanduan() {
  const { kategori } = useParams()
  const panduan = cariPanduan(kategori)

  if (!panduan) {
    return (
      <HalamanDetail judul="Panduan P3K" kembali="/chatbot" aksi={<Tombol119 className="w-full" />}>
        <div className="space-y-4 py-10 text-center">
          <p>Panduan ini belum tersedia.</p>
          <Tombol to="/panduan-119">Lihat panduan yang ada</Tombol>
        </div>
      </HalamanDetail>
    )
  }

  return (
    <HalamanDetail
      judul={panduan.judul}
      kembali="/chatbot"
      aksi={
        <div className="grid grid-cols-2 gap-3">
          <Tombol to="/chatbot">Tanya AI</Tombol>
          <Tombol119 />
        </div>
      }
    >
      <Catatan warna="merah" ikon={TriangleAlert} judul="Telepon 119 jika:">
        <p className="text-base">{panduan.telepon119}</p>
      </Catatan>
      <LangkahP3K langkah={panduan.langkah} />
      <p className="text-sm text-redup">
        Panduan ini tersimpan di aplikasi dan tetap bisa dibuka saat AI tidak tersedia. Bukan pengganti tenaga medis.
      </p>
    </HalamanDetail>
  )
}

export function LangkahP3K({ langkah }) {
  return (
    <ol className="space-y-6">
      {langkah.map(([judul, isi], i) => (
        <li key={judul} className="flex gap-4">
          <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-utama text-sm font-bold text-white">{i + 1}</span>
          <div>
            <p className="font-semibold">{judul}</p>
            <p className="text-redup">{isi}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}
