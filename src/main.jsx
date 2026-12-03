import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import App from './App.jsx'
import { ReservasProvider } from './context/ReservasProvider.jsx'
import { ToastProvider } from './components/ui/ToastProvider.jsx'
import { ErrorBoundary } from './components/ErrorBoundary.jsx'
import { iniciarMonitoreo } from './servicios/monitoreo.js'
import { BASE } from './servicios/entorno.js'
import './index.css'

// Monitoreo continuo: errores y métricas de rendimiento (Web Vitals)
iniciarMonitoreo()

// En GitHub Pages la app vive en /nombre-del-repo/ → el router necesita esa base
const basename = BASE.replace(/\/$/, '') || '/'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      {/* reducedMotion="user": respeta la preferencia "reducir movimiento" del sistema */}
      <MotionConfig reducedMotion="user">
        <BrowserRouter basename={basename}>
          <ReservasProvider>
            <ToastProvider>
              <App />
            </ToastProvider>
          </ReservasProvider>
        </BrowserRouter>
      </MotionConfig>
    </ErrorBoundary>
  </StrictMode>,
)
