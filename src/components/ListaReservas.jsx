import { memo, useDeferredValue, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Insignia, Vacio } from './ui/Basicos.jsx'
import { Boton } from './ui/Boton.jsx'
import { Icono } from './ui/Icono.jsx'
import { formatoCorto } from '../utils/fechas.js'
import { vencioTolerancia } from '../utils/reservas.js'
import { useAhora } from '../hooks/useAhora.js'

const FILTROS = [
  ['activas', 'Activas'],
  ['completada', 'Completadas'],
  ['no_asistio', 'No asistió'],
  ['cancelada', 'Canceladas'],
  ['todas', 'Todas'],
]

/**
 * Una fila de la lista. React.memo: si se escribe en el buscador o cambia otra
 * reserva, las tarjetas que no cambiaron no se vuelven a dibujar.
 */
const TarjetaReserva = memo(function TarjetaReserva({ reserva: r, nombreMesa, modo, ahora, onEditar, onCambiarEstado }) {
  const vencida = modo === 'admin' && vencioTolerancia(r, ahora)
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -30, height: 0, marginBottom: 0 }}
      className={`reserva reserva--${r.estado}`}
    >
      <div className="reserva__fecha">
        <strong>{r.hora}</strong>
        <span>{formatoCorto(r.fecha)}</span>
      </div>
      <div className="reserva__info">
        <p className="reserva__nombre">
          {r.cliente.nombre} <Insignia estado={r.estado} />
        </p>
        <p className="reserva__meta">
          <span><Icono nombre="personas" tam={14} /> {r.personas}</span>
          <span><Icono nombre="mesa" tam={14} /> {nombreMesa}</span>
          <span><Icono nombre="telefono" tam={14} /> {r.cliente.telefono}</span>
          <span className="codigo">#{r.codigo}</span>
        </p>
        {r.notas && <p className="reserva__notas">“{r.notas}”</p>}
      </div>
      <div className="reserva__acciones">
        {modo === 'admin' && r.estado === 'confirmada' && (
          <>
            {vencida && (
              <Boton tam="sm" variante="fantasma" icono="ausente" onClick={() => onCambiarEstado(r, 'no_asistio')}>No asistió</Boton>
            )}
            <Boton tam="sm" variante="secundario" icono="check" onClick={() => onCambiarEstado(r, 'llego')}>Llegó</Boton>
            {!vencida && <Boton tam="sm" variante="fantasma" icono="editar" onClick={() => onEditar(r)} aria-label={`Editar reserva de ${r.cliente.nombre}`} />}
          </>
        )}
        {modo === 'admin' && r.estado === 'llego' && (
          <Boton tam="sm" variante="secundario" onClick={() => onCambiarEstado(r, 'completada')}>Finalizar</Boton>
        )}
        {r.estado === 'confirmada' && !vencida && (
          <Boton tam="sm" variante="peligro" icono="x" onClick={() => onCambiarEstado(r, 'cancelada')} aria-label={`Cancelar reserva de ${r.cliente.nombre}`}>
            {modo === 'cliente' ? 'Cancelar' : ''}
          </Boton>
        )}
      </div>
    </motion.li>
  )
})

/**
 * Lista de reservas con búsqueda y filtro por estado.
 * modo 'admin': acciones de gestión · modo 'cliente': solo cancelar.
 * useDeferredValue: el texto del buscador se actualiza al instante y el filtrado
 * (más costoso) se hace con baja prioridad, así escribir nunca se siente lento.
 */
export function ListaReservas({ reservas, mesas, modo = 'admin', onEditar, onCambiarEstado, mostrarFiltros = true, vacio }) {
  const [texto, setTexto] = useState('')
  const [estado, setEstado] = useState('activas')
  const textoDiferido = useDeferredValue(texto)
  const ahora = useAhora() // se actualiza cada minuto (habilita "No asistió" al vencer la tolerancia)

  const nombres = useMemo(() => Object.fromEntries(mesas.map((m) => [m.id, m.nombre])), [mesas])

  const filtradas = useMemo(() => {
    const t = textoDiferido.trim().toLowerCase()
    return reservas
      .filter((r) => (estado === 'todas' ? true : estado === 'activas' ? ['confirmada', 'llego'].includes(r.estado) : r.estado === estado))
      .filter((r) => !t || [r.cliente.nombre, r.cliente.telefono, r.codigo].some((v) => v?.toLowerCase().includes(t)))
      .sort((a, b) => (estado === 'activas' ? 1 : -1) * (a.fecha + a.hora).localeCompare(b.fecha + b.hora))
      .slice(0, 100) // tope de filas visibles para mantener la lista fluida
  }, [reservas, textoDiferido, estado])

  return (
    <div className="lista">
      {mostrarFiltros && (
        <div className="lista__filtros">
          <label className="buscador">
            <Icono nombre="buscar" tam={18} />
            <input
              type="search"
              placeholder="Buscar por nombre, celular o código"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              aria-label="Buscar reservas"
            />
          </label>
          <div className="segmentos" role="tablist" aria-label="Filtrar por estado">
            {FILTROS.map(([v, e]) => (
              <button key={v} role="tab" aria-selected={estado === v} onClick={() => setEstado(v)} className={estado === v ? 'activo' : ''}>
                {estado === v && <motion.span layoutId="seg-filtro" className="segmentos__fondo" />}
                <span>{e}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {filtradas.length === 0 ? (
        vacio ?? <Vacio icono="lista" titulo="No hay reservas con esos filtros" />
      ) : (
        <ul className={`lista__items ${texto !== textoDiferido ? 'lista__items--actualizando' : ''}`}>
          <AnimatePresence initial={false}>
            {filtradas.map((r) => (
              <TarjetaReserva
                key={r.id}
                reserva={r}
                nombreMesa={nombres[r.mesaId] ?? '—'}
                modo={modo}
                ahora={ahora}
                onEditar={onEditar}
                onCambiarEstado={onCambiarEstado}
              />
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  )
}
