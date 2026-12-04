import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import Profil from './pages/Profil.jsx'
import Darurat from './pages/Darurat.jsx'
import EmergencyFallback from './pages/EmergencyFallback.jsx'
import NotFound from './pages/NotFound.jsx'

/**
 * Daftar halaman. Routing dilakukan di browser (React Router),
 * jadi Nginx cukup mengarahkan semua path ke index.html (try_files).
 */
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/darurat" element={<Darurat />} />
        <Route path="/panduan-119" element={<EmergencyFallback />} />
        <Route path="/profil" element={<Profil />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
