import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, ChevronRight, Contact, IdCard, LogOut, ShieldCheck, ShieldUser, UserRound } from 'lucide-react'
import { Dialog, LabelSimulasi, Tombol } from '../components/ui.jsx'
import { keluar, useSimulasi } from '../services/simulasi'

/** Desain 18: Profil pengguna. */
export default function Profil() {
  const navigate = useNavigate()
  const { akun, profil, pengaturan } = useSimulasi()
  const [dialog, setDialog] = useState(false)

  if (!akun) {
    return (
      <div className="space-y-3 pt-10 text-center">
        <UserRound size={56} aria-hidden="true" className="mx-auto text-redup" />
        <h1 className="text-2xl font-bold">Kamu belum masuk</h1>
        <p className="pb-3 text-redup">Masuk untuk mengisi profil kesehatan dan mengatur apa yang boleh dilihat penolong.</p>
        <Tombol to="/login" className="w-full">Masuk ke Akun</Tombol>
        <Tombol to="/register" gaya="garis" className="w-full">Buat akun</Tombol>
      </div>
    )
  }

  const dibagikan = Object.values(profil.bagikan).filter(Boolean).length
  const ringkas = [profil.golonganDarah, ...profil.penyakit.slice(0, 1), profil.alergi.length && `${profil.alergi.length} alergi`].filter(Boolean)

  const menu = [
    { to: '/profil/kesehatan', ikon: IdCard, judul: 'Profil kesehatan', isi: ringkas.join(' • ') || 'Belum diisi', ubah: true },
    { to: '/profil/kesehatan#bagikan', ikon: ShieldUser, judul: 'Data yang dibagikan', isi: `${dibagikan} dari 5 data boleh dilihat penolong` },
    { to: '/profil/pengaturan', ikon: Bell, judul: 'Notifikasi & lokasi', isi: `Radius ${pengaturan.radius >= 1000 ? `${pengaturan.radius / 1000} km` : `${pengaturan.radius} m`} • pin ${pengaturan.tampilkanPin ? 'tampil' : 'disembunyikan'}` },
    { to: '/profil/kesehatan#kontak', ikon: Contact, judul: 'Kontak darurat', isi: profil.kontakNama ? `${profil.kontakNama} • ${profil.kontakNomor}` : 'Belum diisi' },
    { to: '/privasi', ikon: ShieldCheck, judul: 'Privasi & data' },
  ]

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Profil</h1>
      <div className="flex items-center gap-4">
        <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-full bg-utama-muda text-xl font-bold text-utama">{akun.nama[0].toUpperCase()}</span>
        <div className="min-w-0">
          <p className="truncate text-lg font-bold">{akun.nama}</p>
          <p className="truncate text-redup">{akun.email}</p>
        </div>
      </div>

      <LabelSimulasi>Akun dan profil ini hanya ada di browser ini.</LabelSimulasi>

      <ul className="space-y-3">
        {menu.map(({ to, ikon: Ikon, judul, isi, ubah }) => (
          <li key={judul}>
            <Link to={to} className="flex min-h-14 items-center gap-4 rounded-xl border p-4 hover:bg-latar">
              <Ikon size={22} aria-hidden="true" className={`shrink-0 ${ubah ? 'text-utama' : 'text-redup'}`} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{judul}</span>
                {isi && <span className="block text-sm break-words text-redup">{isi}</span>}
              </span>
              {ubah ? <span className="rounded-lg bg-utama-muda px-3 py-1 text-sm font-semibold text-utama">Ubah</span> : <ChevronRight size={18} aria-hidden="true" className="text-redup" />}
            </Link>
          </li>
        ))}
      </ul>

      <button type="button" onClick={() => setDialog(true)} className="flex min-h-14 w-full items-center gap-4 rounded-xl border p-4 font-semibold text-darurat hover:bg-darurat-muda">
        <LogOut size={22} aria-hidden="true" /> Keluar
      </button>

      <Dialog buka={dialog} onTutup={() => setDialog(false)} judul="Keluar dari CareLink?">
        <p className="mt-2 text-redup">Profil kesehatan, pengaturan, dan riwayat di browser ini ikut dihapus.</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Tombol gaya="garis" ukuran="sedang" onClick={() => setDialog(false)}>Tidak jadi</Tombol>
          <Tombol gaya="darurat" ukuran="sedang" onClick={() => { keluar(); navigate('/login') }}>Keluar</Tombol>
        </div>
      </Dialog>
    </div>
  )
}
