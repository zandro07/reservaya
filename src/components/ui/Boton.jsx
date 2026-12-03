import { motion } from 'framer-motion'
import { Icono } from './Icono.jsx'

/**
 * Botón reutilizable con variantes y microinteracción (escala al presionar).
 * variante: 'primario' | 'secundario' | 'fantasma' | 'peligro'
 */
export function Boton({ variante = 'primario', icono, children, className = '', tam = 'md', ...props }) {
  return (
    <motion.button
      whileTap={{ scale: props.disabled ? 1 : 0.96 }}
      whileHover={{ y: props.disabled ? 0 : -1 }}
      className={`btn btn--${variante} btn--${tam} ${className}`}
      {...props}
    >
      {icono && <Icono nombre={icono} tam={tam === 'sm' ? 16 : 18} />}
      {children && <span>{children}</span>}
    </motion.button>
  )
}
