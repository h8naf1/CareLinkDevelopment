import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertTriangle, HandHeart, Siren } from 'lucide-react'
import { toast } from 'sonner'
import MapRadar, { LabelPeta } from '../components/MapRadar.jsx'
import { Catatan, Saklar, Tombol } from '../components/ui.jsx'
import { cekCoreService, pesanError } from '../services/api'
import { useFaskes } from '../services/faskes'
import { formatJarak } from '../services/geo'
import { useLokasi } from '../services/lokasi.jsx'
import { simpanPengaturan, useSesi } from '../services/sesi'

/** Desain 04: Beranda, peta, dan tombol SOS. */
export default function Beranda() {
  const navigate = useNavigate()
  const { akun, pengaturan, permintaan, bantuan, sekitar } = useSesi()
  const { pusat, status, diizinkan, minta } = useLokasi(true)
  const { memuat, daftar } = useFaskes(pusat)
  const [coreHidup, setCoreHidup] = useState(true)

  useEffect(() => {
    cekCoreService().then((hasil) => setCoreHidup(Boolean(hasil)))
  }, [])

  const penanda = useMemo(
    () => daftar.map((f) => ({ id: f.id, lat: f.lat, lng: f.lng, label: f.nama, jenis: f.jenis.id })),
    [daftar],
  )
  const bukaFaskes = useCallback((p) => navigate(`/faskes/${p.id}`), [navigate])
  const bantuanAktif = permintaan?.status === 'mencari' || permintaan?.status === 'menuju'
  const sedangMembantu = bantuan?.status === 'menuju' || bantuan?.status === 'sampai'

  return (
    <div className="space-y-4">
      {!coreHidup && (
        <Catatan warna="kuning" ikon={AlertTriangle}>
          Layanan utama sedang tidak tersedia. Anda tetap bisa membuka{' '}
          <Link to="/panduan-119" className="font-semibold text-darurat-tua underline">Panduan Darurat & 119</Link>.
        </Catatan>
      )}

      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Halo{akun ? `, ${akun.nama.split(' ')[0]}` : ''}</h1>
          <p className="text-redup">
            {akun ? 'Posisimu belum dibagikan ke siapa pun' : <Link to="/login" className="font-semibold text-utama underline">Masuk ke akun CareLink</Link>}
          </p>
        </div>
        <Link to="/peta" className="inline-flex min-h-11 shrink-0 items-center rounded-full border bg-latar px-3 text-sm font-medium hover:bg-slate-100">
          {memuat && 'Mencari faskes'}
          {!memuat && (daftar.length ? `Faskes ${formatJarak(daftar[0].km)}` : 'Cari faskes')}
        </Link>
      </div>

      <MapRadar pusat={pusat} radius={pengaturan.radius} penanda={penanda} onPilih={bukaFaskes} labelPusat={status === 'aktif' ? 'Lokasi Anda' : 'Kampus UII'}>
        {status === 'mencari' && <LabelPeta>Mencari lokasi</LabelPeta>}
        {status === 'ditolak' && (
          <Tombol gaya="garis" ukuran="kecil" {...(diizinkan ? { onClick: minta } : { to: '/profil/pengaturan' })}>
            Lokasi mati. Aktifkan
          </Tombol>
        )}
      </MapRadar>

      <div className="rounded-xl border px-4 py-3">
        <Saklar
          judul="Tampilkan pin saya"
          keterangan="Tampil sebagai area perkiraan, bukan titik persis"
          nilai={pengaturan.tampilkanPin}
          onUbah={(tampilkanPin) => simpanPengaturan({ tampilkanPin }).catch((e) => toast.error(pesanError(e)))}
        />
      </div>

      {akun && (sedangMembantu || sekitar.length > 0) && (
        <Tombol gaya="garis" to={sedangMembantu ? '/bantu/aktif' : '/bantu'} className="w-full">
          <HandHeart size={22} aria-hidden="true" className="text-darurat" />
          {sedangMembantu ? 'Lanjutkan membantu' : `${sekitar.length} orang butuh bantuan di sekitar`}
        </Tombol>
      )}

      <div className="pt-1">
        <Tombol gaya="darurat" to={bantuanAktif ? '/darurat/status' : akun ? '/darurat' : '/login'} className="w-full">
          <Siren size={22} aria-hidden="true" />
          {bantuanAktif ? 'Lihat status bantuan' : 'Saya butuh bantuan'}
        </Tombol>
        <p className="mt-2 text-center text-sm text-balance text-redup">Tekan jika darurat. Untuk kondisi berat, tetap telepon 119.</p>
      </div>
    </div>
  )
}
