import { memo } from 'react'
import { motion } from 'framer-motion'

const TURNOS = [
  { nombre: 'Almuerzo', desde: '12:00', hasta: '16:59' },
  { nombre: 'Cena', desde: '17:00', hasta: '23:59' },
]

/**
 * Horarios agrupados por turno. Cada botón muestra la disponibilidad real
 * (mesas libres) y se deshabilita si está lleno o ya pasó: así el cliente
 * nunca puede elegir un horario ocupado.
 */
export const SelectorHorario = memo(function SelectorHorario({ disponibilidad, valor, onSeleccionar }) {
  return (
    <div className="horarios">
      {TURNOS.map((turno) => {
        const lista = disponibilidad.filter((h) => h.hora >= turno.desde && h.hora <= turno.hasta)
        if (!lista.length) return null
        return (
          <fieldset key={turno.nombre} className="horarios__turno">
            <legend>{turno.nombre}</legend>
            <div className="horarios__lista">
              {lista.map(({ hora, libres, total, pasado }, i) => {
                const lleno = libres === 0
                const pocos = !lleno && libres <= Math.max(1, Math.floor(total / 4))
                return (
                  <motion.button
                    key={hora}
                    type="button"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.02 }}
                    whileTap={{ scale: lleno ? 1 : 0.94 }}
                    disabled={lleno}
                    aria-pressed={valor === hora}
                    onClick={() => onSeleccionar(hora)}
                    className={['slot', valor === hora && 'slot--sel', lleno && 'slot--lleno', pocos && 'slot--pocos']
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <span className="slot__hora">{hora}</span>
                    <span className="slot__estado">
                      {pasado ? 'Pasado' : lleno ? 'Lleno' : pocos ? `Quedan ${libres}` : 'Disponible'}
                    </span>
                  </motion.button>
                )
              })}
            </div>
          </fieldset>
        )
      })}
    </div>
  )
})
