import { memo, useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ToastContext } from '../../context/contextos.js'
import { Icono } from './Icono.jsx'

const Toast = memo(function Toast({ toast, onCerrar }) {
  // useEffect: se cierra solo (más tiempo si tiene botón "Deshacer")
  useEffect(() => {
    const id = setTimeout(() => onCerrar(toast.id), toast.accion ? 6000 : 3500)
    return () => clearTimeout(id)
  }, [toast.id, toast.accion, onCerrar])

  return (
    <motion.div
      layout
      className={`toast toast--${toast.tipo}`}
      role="status"
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 80 }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={(_, info) => Math.abs(info.offset.x) > 80 && onCerrar(toast.id)}
    >
      <Icono nombre={toast.tipo === 'error' ? 'alerta' : 'check'} />
      <span>{toast.mensaje}</span>
      {toast.accion && (
        <button
          className="toast__accion"
          onClick={() => {
            toast.accion.alHacer()
            onCerrar(toast.id)
          }}
        >
          {toast.accion.texto}
        </button>
      )}
      <button className="toast__cerrar" onClick={() => onCerrar(toast.id)} aria-label="Cerrar notificación">
        <Icono nombre="x" tam={16} />
      </button>
    </motion.div>
  )
})

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const cerrar = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  /** toast(mensaje, tipo, { accion: { texto: 'Deshacer', alHacer: fn } }) */
  const mostrar = useCallback((mensaje, tipo = 'ok', opciones = {}) => {
    setToasts((t) => [...t.slice(-2), { id: Date.now() + Math.random(), mensaje, tipo, accion: opciones.accion }])
  }, [])

  return (
    <ToastContext.Provider value={mostrar}>
      {children}
      <div className="toasts" aria-live="polite">
        <AnimatePresence>
          {toasts.map((t) => (
            <Toast key={t.id} toast={t} onCerrar={cerrar} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}
