import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Icono } from './Icono.jsx'

/** Ventana modal accesible: cierra con Esc, clic fuera o botón; enfoca el diálogo al abrir. */
export function Modal({ abierto, onCerrar, titulo, children, ancho = 560 }) {
  const ref = useRef(null)
  // Se guarda onCerrar en una ref: así el efecto no se repite en cada render del padre
  // (si se repitiera, el foco saltaría al diálogo mientras el usuario escribe)
  const cerrarRef = useRef(onCerrar)
  useEffect(() => {
    cerrarRef.current = onCerrar
  })

  useEffect(() => {
    if (!abierto) return
    const anterior = document.activeElement
    const alTeclear = (e) => e.key === 'Escape' && cerrarRef.current()
    document.addEventListener('keydown', alTeclear)
    document.body.style.overflow = 'hidden'
    ref.current?.focus()
    return () => {
      document.removeEventListener('keydown', alTeclear)
      document.body.style.overflow = ''
      anterior?.focus?.() // devolver el foco al botón que abrió el modal (accesibilidad)
    }
  }, [abierto])

  return (
    <AnimatePresence>
      {abierto && (
        <motion.div
          className="modal__fondo"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}
        >
          <motion.div
            ref={ref}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={titulo}
            className="modal"
            style={{ maxWidth: ancho }}
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          >
            <header className="modal__cabecera">
              <h2>{titulo}</h2>
              <button className="btn-icono" onClick={onCerrar} aria-label="Cerrar">
                <Icono nombre="x" />
              </button>
            </header>
            <div className="modal__cuerpo">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
