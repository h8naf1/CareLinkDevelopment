import { Route, Routes } from 'react-router-dom'
import Layout, { GulirKeAtas } from './components/Layout.jsx'
import PendengarDarurat from './components/PendengarDarurat.jsx'
import { LokasiProvider } from './services/lokasi.jsx'
import Beranda from './pages/Beranda.jsx'
import Peta from './pages/Peta.jsx'
import DetailFaskes from './pages/DetailFaskes.jsx'
import Chatbot from './pages/Chatbot.jsx'
import DetailPanduan from './pages/DetailPanduan.jsx'
import Riwayat from './pages/Riwayat.jsx'
import Profil from './pages/Profil.jsx'
import ProfilKesehatan from './pages/ProfilKesehatan.jsx'
import Pengaturan from './pages/Pengaturan.jsx'
import Privasi from './pages/Privasi.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import Darurat from './pages/Darurat.jsx'
import StatusBantuan from './pages/StatusBantuan.jsx'
import BantuanSelesai from './pages/BantuanSelesai.jsx'
import { Membantu, NotifikasiDarurat, TerimaKasih } from './pages/Penolong.jsx'
import EmergencyFallback from './pages/EmergencyFallback.jsx'
import NotFound from './pages/NotFound.jsx'

/**
 * Daftar halaman. Routing dilakukan di browser (React Router),
 * jadi Nginx cukup mengarahkan semua path ke index.html (try_files).
 * Angka di komentar = nomor layar di desain Figma.
 */
export default function App() {
  return (
    <LokasiProvider>
      <GulirKeAtas />
      <PendengarDarurat />
      <Routes>
        {/* Dengan navigasi bawah */}
        <Route element={<Layout />}>
          <Route path="/" element={<Beranda />} /> {/* 04 */}
          <Route path="/peta" element={<Peta />} /> {/* 15 */}
          <Route path="/chatbot" element={<Chatbot />} /> {/* 13 */}
          <Route path="/riwayat" element={<Riwayat />} /> {/* 17 */}
          <Route path="/profil" element={<Profil />} /> {/* 18 */}
          <Route path="/panduan-119" element={<EmergencyFallback />} /> {/* cadangan SJK */}
          <Route path="/darurat/selesai" element={<BantuanSelesai />} /> {/* 09 */}
        </Route>

        <Route path="/login" element={<Login />} /> {/* 01 */}
        <Route path="/register" element={<Register />} /> {/* 02 */}
        <Route path="/profil/kesehatan" element={<ProfilKesehatan />} /> {/* 03 */}
        <Route path="/profil/pengaturan" element={<Pengaturan />} /> {/* 19 */}
        <Route path="/privasi" element={<Privasi />} />
        <Route path="/panduan/:kategori" element={<DetailPanduan />} /> {/* 14 */}
        <Route path="/faskes/:id" element={<DetailFaskes />} /> {/* 16 */}

        {/* Meminta bantuan */}
        <Route path="/darurat" element={<Darurat />} /> {/* 05 */}
        <Route path="/darurat/status" element={<StatusBantuan />} /> {/* 06 & 07 */}

        {/* Membantu orang lain */}
        <Route path="/bantu" element={<NotifikasiDarurat />} /> {/* 10 */}
        <Route path="/bantu/aktif" element={<Membantu />} /> {/* 11 */}
        <Route path="/bantu/selesai" element={<TerimaKasih />} /> {/* 12 */}

        <Route path="*" element={<NotFound />} />
      </Routes>
    </LokasiProvider>
  )
}
