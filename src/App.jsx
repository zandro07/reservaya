import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Navegacion, Pie } from './components/Navegacion.jsx'
import { ErrorBoundary } from './components/ErrorBoundary.jsx'
import { CargandoPagina } from './components/ui/Esqueleto.jsx'
import { useEstadoReservas } from './context/contextos.js'
import { sesionAdminActiva } from './utils/sesion.js'
import Inicio from './pages/Inicio.jsx'

// Code splitting: cada página se descarga solo cuando el usuario entra a ella.
// El panel del administrador (el más pesado) no se descarga para los clientes.
const Reservar = lazy(() => import('./pages/Reservar.jsx'))
const MisReservas = lazy(() => import('./pages/MisReservas.jsx'))
const AdminLogin = lazy(() => import('./pages/AdminLogin.jsx'))
const AdminPanel = lazy(() => import('./pages/AdminPanel.jsx'))
const NoEncontrado = lazy(() => import('./pages/NoEncontrado.jsx'))

/** Transición suave entre páginas + espera de datos y de código */
function Pagina({ children, requiereDatos = true }) {
  const { cargando } = useEstadoReservas()
  return (
    <motion.main
      id="contenido"
      className="pagina"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
    >
      {/* Si una página falla, solo esa página muestra el error (el menú sigue funcionando) */}
      <ErrorBoundary>
        <Suspense fallback={<CargandoPagina />}>
          {requiereDatos && cargando ? <CargandoPagina texto="Conectando con la base de datos…" /> : children}
        </Suspense>
      </ErrorBoundary>
    </motion.main>
  )
}

function RutaProtegida({ children }) {
  return sesionAdminActiva() ? children : <Navigate to="/admin" replace />
}

export default function App() {
  const location = useLocation()
  return (
    <>
      <a href="#contenido" className="saltar">Saltar al contenido</a>
      <Navegacion />
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<Pagina requiereDatos={false}><Inicio /></Pagina>} />
          <Route path="/reservar" element={<Pagina><Reservar /></Pagina>} />
          <Route path="/mis-reservas" element={<Pagina><MisReservas /></Pagina>} />
          <Route path="/admin" element={<Pagina requiereDatos={false}><AdminLogin /></Pagina>} />
          <Route path="/admin/panel" element={<RutaProtegida><Pagina><AdminPanel /></Pagina></RutaProtegida>} />
          <Route path="*" element={<Pagina requiereDatos={false}><NoEncontrado /></Pagina>} />
        </Routes>
      </AnimatePresence>
      <Pie />
    </>
  )
}
