import { NavLink, Outlet } from 'react-router-dom'
import { HeartPulse, Map, Siren, User, BookOpen } from 'lucide-react'

const menu = [
  { to: '/', label: 'Peta', icon: Map },
  { to: '/darurat', label: 'Darurat', icon: Siren },
  { to: '/panduan-119', label: 'Panduan 119', icon: BookOpen },
  { to: '/profil', label: 'Profil', icon: User },
]

/** Kerangka halaman: header + konten + navigasi bawah (mobile-first). */
export default function Layout() {
  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col">
      <header className="flex items-center gap-2 bg-white px-4 py-3 shadow-sm">
        <HeartPulse className="text-red-600" />
        <span className="text-lg font-bold">CareLink</span>
      </header>

      <main className="flex-1 p-4 pb-24">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 mx-auto flex max-w-3xl justify-around border-t bg-white py-2">
        {menu.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center text-xs ${isActive ? 'text-red-600' : 'text-slate-500'}`
            }
          >
            <Icon size={22} />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
