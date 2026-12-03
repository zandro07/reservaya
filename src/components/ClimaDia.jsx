import { memo } from 'react'
import { motion } from 'framer-motion'
import { useClimaDelDia } from '../hooks/useApisExternas.js'
import { Icono } from './ui/Icono.jsx'
import { Esqueleto } from './ui/Esqueleto.jsx'

/**
 * Pronóstico del día elegido (API Open-Meteo) y sugerencia de zona.
 * Ayuda al cliente a decidir entre Salón y Terraza, y al administrador a planificar.
 */
export const ClimaDia = memo(function ClimaDia({ fecha, compacto = false }) {
  const { clima, cargando, error, fueraDeRango } = useClimaDelDia(fecha)

  if (cargando) {
    return (
      <div className="clima clima--cargando" aria-busy="true">
        <Esqueleto alto={28} ancho={28} redondo />
        <Esqueleto alto={14} ancho={160} />
      </div>
    )
  }
  if (error) return <p className="clima clima--info">Pronóstico del clima no disponible en este momento.</p>
  if (fueraDeRango || !clima) return <p className="clima clima--info">El pronóstico del clima se publica 16 días antes.</p>

  const terraza = clima.zonaSugerida === 'Terraza'
  return (
    <motion.div
      className={`clima ${compacto ? 'clima--compacto' : ''}`}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      aria-label={`Pronóstico: ${clima.texto}, máxima ${clima.max} grados, mínima ${clima.min} grados, ${clima.lluvia}% de probabilidad de lluvia`}
    >
      <span className={`clima__icono clima__icono--${clima.icono}`}>
        <Icono nombre={clima.icono} tam={compacto ? 22 : 28} />
      </span>
      <div className="clima__texto">
        <strong>
          {clima.max}° / {clima.min}° · {clima.texto}
        </strong>
        <small>Lluvia {clima.lluvia}% · Lima</small>
      </div>
      {!compacto && (
        <p className={`clima__sugerencia ${terraza ? 'clima__sugerencia--terraza' : ''}`}>
          {terraza ? 'Buen clima para la terraza' : 'Te recomendamos el salón'}
        </p>
      )}
    </motion.div>
  )
})
