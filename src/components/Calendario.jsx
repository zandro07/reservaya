import { memo, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { DIAS_CORTOS, MESES, desdeISO, hoyISO, semanasDelMes, sumarDias } from '../utils/fechas.js'
import { Icono } from './ui/Icono.jsx'

const SIN_MARCAS = {}

/**
 * Calendario interactivo reutilizable.
 * - Cliente: elegir fecha (minFecha bloquea días pasados).
 * - Administrador: ver cantidad de reservas por día (marcas) y nivel de ocupación.
 * - Feriados del Perú (API Nager.Date) marcados como días de alta demanda.
 * Gestos: deslizar a izquierda/derecha cambia de mes. Teclado: flechas mueven el día.
 * React.memo: solo se vuelve a dibujar si cambian sus props.
 */
export const Calendario = memo(function Calendario({
  valor,
  onSeleccionar,
  marcas = SIN_MARCAS,
  feriados = SIN_MARCAS,
  minFecha,
  maxFecha,
  compacto = false,
}) {
  const base = desdeISO(valor || hoyISO())
  const [vista, setVista] = useState({ anio: base.getFullYear(), mes: base.getMonth() })
  const [direccion, setDireccion] = useState(0)

  // useEffect: si la fecha seleccionada cambia desde fuera, mostrar su mes
  useEffect(() => {
    if (!valor) return
    const d = desdeISO(valor)
    setVista((v) => (v.anio === d.getFullYear() && v.mes === d.getMonth() ? v : { anio: d.getFullYear(), mes: d.getMonth() }))
  }, [valor])

  const semanas = useMemo(() => semanasDelMes(vista.anio, vista.mes), [vista])
  const hoy = hoyISO()

  const moverMes = (delta) => {
    setDireccion(delta)
    setVista(({ anio, mes }) => {
      const d = new Date(anio, mes + delta, 1)
      return { anio: d.getFullYear(), mes: d.getMonth() }
    })
  }

  const deshabilitado = (iso) => (minFecha && iso < minFecha) || (maxFecha && iso > maxFecha)

  const alTeclear = (e) => {
    const pasos = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
    if (!(e.key in pasos) || !valor) return
    e.preventDefault()
    const nuevo = sumarDias(valor, pasos[e.key])
    if (!deshabilitado(nuevo)) onSeleccionar(nuevo)
  }

  const maxMarca = Math.max(1, ...Object.values(marcas))

  return (
    <div className={`calendario ${compacto ? 'calendario--compacto' : ''}`}>
      <div className="calendario__cabecera">
        <button type="button" className="btn-icono" onClick={() => moverMes(-1)} aria-label="Mes anterior">
          <Icono nombre="izq" />
        </button>
        <AnimatePresence mode="wait" initial={false}>
          <motion.h3
            key={`${vista.anio}-${vista.mes}`}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.15 }}
          >
            {MESES[vista.mes]} {vista.anio}
          </motion.h3>
        </AnimatePresence>
        <button type="button" className="btn-icono" onClick={() => moverMes(1)} aria-label="Mes siguiente">
          <Icono nombre="der" />
        </button>
      </div>

      <div className="calendario__dias-semana" aria-hidden="true">
        {DIAS_CORTOS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      <AnimatePresence mode="popLayout" initial={false} custom={direccion}>
        <motion.div
          key={`${vista.anio}-${vista.mes}`}
          role="grid"
          aria-label={`${MESES[vista.mes]} ${vista.anio}`}
          className="calendario__rejilla"
          onKeyDown={alTeclear}
          initial={{ opacity: 0, x: direccion * 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: direccion * -40 }}
          transition={{ duration: 0.2 }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.2}
          onDragEnd={(_, info) => {
            if (info.offset.x < -60) moverMes(1)
            else if (info.offset.x > 60) moverMes(-1)
          }}
        >
          {semanas.flat().map(({ iso, dia, delMes }) => {
            const n = marcas[iso] || 0
            const feriado = feriados[iso]
            const seleccionado = iso === valor
            const off = deshabilitado(iso)
            return (
              <button
                key={iso}
                type="button"
                role="gridcell"
                aria-selected={seleccionado}
                aria-label={`${desdeISO(iso).toLocaleDateString('es-PE', { dateStyle: 'full' })}${n ? `, ${n} reservas` : ''}${feriado ? `, feriado: ${feriado}` : ''}`}
                title={feriado || undefined}
                tabIndex={seleccionado ? 0 : -1}
                disabled={off}
                onClick={() => onSeleccionar(iso)}
                className={[
                  'dia',
                  !delMes && 'dia--fuera',
                  iso === hoy && 'dia--hoy',
                  seleccionado && 'dia--sel',
                  feriado && 'dia--feriado',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {seleccionado && <motion.span layoutId={`sel-${compacto}`} className="dia__fondo" />}
                <span className="dia__num">{dia}</span>
                {feriado && <span className="dia__feriado" aria-hidden="true" />}
                {n > 0 && (
                  <span className="dia__marca" style={{ '--nivel': n / maxMarca }}>
                    {compacto ? '' : n}
                  </span>
                )}
              </button>
            )
          })}
        </motion.div>
      </AnimatePresence>
      <p className="calendario__leyenda">
        {!compacto && (
          <span>
            <i className="punto" /> Reservas del día
          </span>
        )}
        <span>
          <i className="punto punto--feriado" /> Feriado
        </span>
        {!compacto && <span>Desliza para cambiar de mes</span>}
      </p>
    </div>
  )
})
