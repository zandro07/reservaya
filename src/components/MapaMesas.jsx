import { memo } from 'react'
import { motion } from 'framer-motion'

/**
 * Plano visual de mesas por zona. Estado de cada mesa:
 * libre (seleccionable), ocupada o sin capacidad suficiente.
 * zonaSugerida: zona recomendada según el pronóstico del clima (API Open-Meteo).
 */
export const MapaMesas = memo(function MapaMesas({ mesas, disponiblesIds, personas, valor, onSeleccionar, zonaSugerida }) {
  const zonas = [...new Set(mesas.map((m) => m.zona))]
  return (
    <div className="mapa">
      {zonas.map((zona) => (
        <section key={zona} className="mapa__zona">
          <h4>
            {zona}
            {zona === zonaSugerida && <span className="mapa__sugerida">Recomendada por el clima</span>}
          </h4>
          <div className="mapa__mesas">
            {mesas
              .filter((m) => m.zona === zona && m.activa !== false)
              .map((m) => {
                const pequena = m.capacidad < personas
                const libre = disponiblesIds.includes(m.id)
                const estado = pequena ? 'pequena' : libre ? 'libre' : 'ocupada'
                const sel = valor === m.id
                return (
                  <motion.button
                    key={m.id}
                    type="button"
                    layout
                    whileTap={{ scale: libre ? 0.93 : 1 }}
                    whileHover={libre ? { y: -2 } : undefined}
                    disabled={!libre}
                    aria-pressed={sel}
                    aria-label={`${m.nombre}, ${m.capacidad} personas, ${
                      estado === 'libre' ? 'disponible' : estado === 'ocupada' ? 'ocupada' : 'capacidad insuficiente'
                    }`}
                    onClick={() => onSeleccionar(m.id)}
                    className={`mesa mesa--${estado} ${sel ? 'mesa--sel' : ''} mesa--cap${Math.min(m.capacidad, 8)}`}
                  >
                    <span className="mesa__sillas" aria-hidden="true">
                      {Array.from({ length: Math.min(m.capacidad, 8) }).map((_, i) => (
                        <i key={i} />
                      ))}
                    </span>
                    <span className="mesa__tablero">
                      <strong>{m.nombre.replace('Mesa ', '')}</strong>
                      <small>{m.capacidad}p</small>
                    </span>
                  </motion.button>
                )
              })}
          </div>
        </section>
      ))}
      <ul className="mapa__leyenda">
        <li><i className="l-libre" /> Libre</li>
        <li><i className="l-sel" /> Tu elección</li>
        <li><i className="l-ocupada" /> Ocupada</li>
        <li><i className="l-pequena" /> Muy pequeña</li>
      </ul>
    </div>
  )
})
