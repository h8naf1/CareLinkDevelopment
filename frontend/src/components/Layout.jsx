import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Bot, History, House, Map, User } from 'lucide-react'
import BannerOffline from './BannerOffline.jsx'
import { Tombol119 } from './ui.jsx'

const menu = [
  { to: '/', label: 'Beranda', icon: House },
  { to: '/peta', label: 'Map', icon: Map },
  { to: '/chatbot', label: 'Chatbot', icon: Bot },
  { to: '/riwayat', label: 'Riwayat', icon: History },
]

// Desain hanya ada versi HP (390px). Di layar lebar kolomnya tetap selebar HP besar, di tengah.
const KOLOM = 'mx-auto w-full max-w-lg'

/** Kembali ke atas setiap pindah halaman. */
export function GulirKeAtas() {
  const { pathname } = useLocation()
  useEffect(() => {
    // Kurung kurawal wajib: di Chrome terbaru scrollTo() mengembalikan Promise
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

/** Halaman utama: header CareLink + konten + navigasi bawah. */
export default function Layout() {
  return (
    <div className={`${KOLOM} flex min-h-dvh flex-col bg-white sm:border-x`}>
      <header className="flex min-h-14 items-center gap-2 border-b px-4 py-1.5">
        <Link to="/" className="mr-auto inline-flex min-h-11 items-center text-lg font-bold text-utama">CareLink</Link>
        <Tombol119 ringkas ukuran="kecil" />
        <Link to="/profil" aria-label="Profil" className="grid size-11 place-items-center rounded-full border text-tinta hover:bg-latar">
          <User size={20} aria-hidden="true" />
        </Link>
      </header>
      <BannerOffline />

      <main className="flex-1 px-4 pt-6 pb-28">
        <Outlet />
      </main>

      {/* z-20: harus di atas peta Leaflet (petanya dikurung dengan `isolate`) */}
      <nav aria-label="Menu utama" className={`${KOLOM} fixed inset-x-0 bottom-0 z-20 flex border-t bg-white pb-[env(safe-area-inset-bottom)] sm:border-x`}>
        {menu.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs -outline-offset-4 hover:text-utama ${isActive ? 'font-bold text-utama' : 'font-medium text-redup'}`
            }
          >
            <Icon size={22} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

/**
 * Halaman turunan: tombol kembali + judul, tanpa navigasi bawah.
 * `kembali` = tujuan bila halaman dibuka langsung dari tautan (tidak ada riwayat browser).
 * `aksi` = tombol yang menempel di bawah layar.
 */
export function HalamanDetail({ judul, kembali = '/', kanan, aksi, children }) {
  const navigate = useNavigate()
  const { key } = useLocation()
  return (
    <div className={`${KOLOM} flex min-h-dvh flex-col bg-white sm:border-x`}>
      <header className="flex min-h-14 items-center gap-2 border-b px-2 py-1.5 pr-4">
        <button
          type="button"
          aria-label="Kembali"
          onClick={() => (key === 'default' ? navigate(kembali) : navigate(-1))}
          className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-latar"
        >
          <ArrowLeft size={22} aria-hidden="true" />
        </button>
        <h1 className="mr-auto text-lg font-bold">{judul}</h1>
        {kanan}
      </header>
      <BannerOffline />
      <main className="flex flex-1 flex-col">
        <div className="flex-1 space-y-6 px-4 py-6">{children}</div>
        {aksi && <div className="sticky bottom-0 z-20 border-t bg-white p-4">{aksi}</div>}
      </main>
    </div>
  )
}
