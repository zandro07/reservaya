import { memo, useCallback, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { aISO, aMinutos, generarHorarios } from '../utils/fechas.js'
import { conflictosDeMesa } from '../utils/reservas.js'

/** Celda de la agenda que está debajo del puntero (ignora el bloque que se arrastra) */
function celdaEn(info) {
  if (typeof document === 'undefined' || !document.elementsFromPoint) return null
  const x = info.point.x - window.scrollX
  const y = info.point.y - window.scrollY
  const el = document.elementsFromPoint(x, y).find((e) => e.dataset?.celda)
  return el ? { mesaId: el.dataset.mesa, hora: el.dataset.hora } : null
}

/** Bloque de una reserva. Se puede arrastrar a otra mesa u horario (reprogramar). */
const BloqueReserva = memo(function BloqueReserva({ reserva, fila, columna, span, editable, onSeleccionar, onArrastrar, onSoltar }) {
  const arrastro = useRef(false)
  return (
    <motion.button
      layoutId={`bloque-${reserva.id}`}
      initial={{ opacity: 0, scaleX: 0.6 }}
      animate={{ opacity: 1, scaleX: 1 }}
      whileHover={{ y: -2 }}
      drag={editable}
      dragSnapToOrigin
      dragMomentum={false}
      dragElastic={1}
      whileDrag={{ scale: 1.06, zIndex: 30, boxShadow: '0 14px 30px rgb(34 28 24 / 28%)', cursor: 'grabbing' }}
      onDragStart={() => {
        arrastro.current = true
        onArrastrar(reserva, null)
      }}
      onDrag={(_, info) => onArrastrar(reserva, celdaEn(info))}
      onDragEnd={(_, info) => {
        onSoltar(reserva, celdaEn(info))
        // El clic que llega al soltar no debe abrir el detalle
        setTimeout(() => (arrastro.current = false), 50)
      }}
      onClick={() => !arrastro.current && onSeleccionar(reserva)}
      className={`agenda__bloque agenda__bloque--${reserva.estado} ${editable ? 'agenda__bloque--movible' : ''}`}
      style={{ gridRow: fila, gridColumn: `${columna} / span ${span}` }}
      title={`${reserva.hora} · ${reserva.cliente.nombre} · ${reserva.personas} personas${editable ? ' · arrastra para mover' : ''}`}
    >
      <strong>{reserva.cliente.nombre.split(' ')[0]}</strong>
      <small>{reserva.hora} · {reserva.personas}p</small>
    </motion.button>
  )
})

/**
 * Línea de tiempo del día: filas = mesas, columnas = horarios.
 * Cada reserva ocupa visualmente su duración, lo que hace evidente que no hay
 * superposiciones. Interacción avanzada: arrastrar y soltar un bloque para
 * reprogramarlo; mientras se arrastra, el destino se pinta en verde (válido)
 * o rojo (choque, mesa pequeña u horario pasado).
 */
export const AgendaDia = memo(function AgendaDia({ fecha, reservas, mesas, config, onSeleccionar, onVacio, onMover, onMovimientoInvalido }) {
  const [destino, setDestino] = useState(null)
  const ultimaClave = useRef('')

  const horarios = useMemo(() => generarHorarios({ ...config, duracion: 0 }).slice(0, -1), [config])
  const inicio = aMinutos(config.apertura)
  const col = useCallback((hora) => Math.round((aMinutos(hora) - inicio) / config.intervalo) + 2, [inicio, config.intervalo])
  const span = Math.round(config.duracion / config.intervalo)
  const activas = useMemo(() => mesas.filter((m) => m.activa !== false), [mesas])
  const delDia = useMemo(() => reservas.filter((r) => r.fecha === fecha && r.estado !== 'cancelada'), [reservas, fecha])

  /** ¿Se puede mover la reserva a esa celda? Devuelve el motivo si no se puede */
  const evaluar = useCallback(
    (r, celda) => {
      if (!celda) return null
      const mesa = mesas.find((m) => m.id === celda.mesaId)
      const ahora = new Date()
      const pasado = fecha === aISO(ahora) && aMinutos(celda.hora) <= ahora.getHours() * 60 + ahora.getMinutes()
      const choque = conflictosDeMesa(reservas, { fecha, hora: celda.hora, mesaId: celda.mesaId, ignorarId: r.id }, config.duracion).length > 0
      const motivo =
        celda.mesaId === r.mesaId && celda.hora === r.hora ? 'misma' :
        aMinutos(celda.hora) + config.duracion > aMinutos(config.cierre) ? 'Terminaría después del cierre' :
        pasado ? 'Ese horario ya pasó' :
        mesa && mesa.capacidad < r.personas ? `${mesa.nombre} es para ${mesa.capacidad} personas` :
        choque ? `Choca con otra reserva en ${mesa?.nombre}` : ''
      return { ...celda, valido: !motivo, motivo }
    },
    [mesas, reservas, fecha, config],
  )

  const alArrastrar = useCallback(
    (r, celda) => {
      const clave = celda ? `${celda.mesaId}|${celda.hora}` : ''
      if (clave === ultimaClave.current) return // evita re-renderizar en cada píxel
      ultimaClave.current = clave
      setDestino(evaluar(r, celda))
    },
    [evaluar],
  )

  const alSoltar = useCallback(
    (r, celda) => {
      ultimaClave.current = ''
      setDestino(null)
      const d = evaluar(r, celda)
      if (!d || d.motivo === 'misma') return
      if (d.valido) onMover?.(r, { mesaId: d.mesaId, hora: d.hora })
      else onMovimientoInvalido?.(d.motivo)
    },
    [evaluar, onMover, onMovimientoInvalido],
  )

  // Celdas que ocuparía la reserva en el destino (sombra de vista previa)
  const enDestino = (mesaId, hora) =>
    destino &&
    destino.mesaId === mesaId &&
    aMinutos(hora) >= aMinutos(destino.hora) &&
    aMinutos(hora) < aMinutos(destino.hora) + config.duracion

  const hoy = aISO(new Date())

  return (
    <div className={`agenda-scroll ${destino ? 'agenda-scroll--arrastrando' : ''}`} tabIndex={0} aria-label="Agenda del día por mesa">
      <div className="agenda" style={{ gridTemplateColumns: `88px repeat(${horarios.length}, minmax(28px, 1fr))` }}>
        <div className="agenda__esquina" style={{ gridRow: 1, gridColumn: 1 }}>Mesa</div>
        {horarios
          .filter((h) => h.endsWith(':00'))
          .map((h) => (
            <div key={h} className="agenda__hora" style={{ gridRow: 1, gridColumn: `${col(h)} / span ${60 / config.intervalo}` }}>
              {h}
            </div>
          ))}
        {activas.map((m, i) => {
          const fila = i + 2
          return (
            <div key={m.id} className="agenda__fila" style={{ display: 'contents' }}>
              <div className="agenda__mesa" style={{ gridRow: fila }}>
                <strong>{m.nombre}</strong>
                <small>{m.capacidad}p · {m.zona}</small>
              </div>
              {horarios.map((h) => (
                <button
                  key={h}
                  data-celda="1"
                  data-mesa={m.id}
                  data-hora={h}
                  className={[
                    'agenda__celda',
                    enDestino(m.id, h) && (destino.valido ? 'agenda__celda--ok' : 'agenda__celda--error'),
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={{ gridRow: fila, gridColumn: col(h) }}
                  onClick={() => onVacio?.({ hora: h, mesaId: m.id })}
                  aria-label={`Nueva reserva ${m.nombre} ${h}`}
                />
              ))}
              {delDia
                .filter((r) => r.mesaId === m.id)
                .map((r) => (
                  <BloqueReserva
                    key={r.id}
                    reserva={r}
                    fila={fila}
                    columna={col(r.hora)}
                    span={Math.min(span, horarios.length - col(r.hora) + 2)}
                    editable={Boolean(onMover) && r.estado === 'confirmada' && fecha >= hoy}
                    onSeleccionar={onSeleccionar}
                    onArrastrar={alArrastrar}
                    onSoltar={alSoltar}
                  />
                ))}
            </div>
          )
        })}
      </div>
      {destino && destino.motivo && destino.motivo !== 'misma' && (
        <p className="agenda__aviso" role="status">{destino.motivo}</p>
      )}
    </div>
  )
})
