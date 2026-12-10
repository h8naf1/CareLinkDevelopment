import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'sonner'
import 'leaflet/dist/leaflet.css'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
      {/* Di atas navigasi bawah, supaya tidak menutupi header dan peringatan */}
      <Toaster richColors duration={2500} visibleToasts={1} position="bottom-center" offset={96} mobileOffset={{ bottom: 96 }} style={{ '--success-text': '#00453f' }} />
    </BrowserRouter>
  </StrictMode>,
)
