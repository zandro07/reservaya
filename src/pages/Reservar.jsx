import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useAccionesReservas, useEstadoReservas, useToast } from '../context/contextos.js'
import { disponibilidadDelDia, mesasDisponibles, validarReserva } from '../utils/reservas.js'
import { aHora, aMinutos, formatoLargo, hoyISO, sumarDias } from '../utils/fechas.js'
import { Calendario } from '../components/Calendario.jsx'
import { SelectorHorario } from '../components/SelectorHorario.jsx'
import { MapaMesas } from '../components/MapaMesas.jsx'
import { CamposCliente } from '../components/CamposCliente.jsx'
import { Contador } from '../components/ui/Basicos.jsx'
import { Boton } from '../components/ui/Boton.jsx'
import { Icono } from '../components/ui/Icono.jsx'
import { useAhora } from '../hooks/useAhora.js'
import { useClimaDelDia, useFeriados } from '../hooks/useApisExternas.js'
import { ClimaDia } from '../components/ClimaDia.jsx'
import { RESTAURANTE } from '../data/seed.js'

/** Archivo .ics para que el cliente agregue la reserva a su calendario (Google, Outlook, iPhone) */
function descargarICS(reserva, mesa, duracion) {
  const f = reserva.fecha.replaceAll('-', '')
  const ini = reserva.hora.replace(':', '')
  const fin = aHora(aMinutos(reserva.hora) + duracion).replace(':', '')
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ReservaYa//ES', 'BEGIN:VEVENT',
    `UID:${reserva.id}@reservaya`, `DTSTART;TZID=America/Lima:${f}T${ini}00`, `DTEND;TZID=America/Lima:${f}T${fin}00`,
    `SUMMARY:Reserva en ${RESTAURANTE.nombre} (${reserva.personas} personas)`,
    `LOCATION:${RESTAURANTE.direccion}`,
    `DESCRIPTION:Código ${reserva.codigo} · ${mesa?.nombre ?? ''} ${mesa?.zona ?? ''}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n')
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
  Object.assign(document.createElement('a'), { href: url, download: `reserva-${reserva.codigo}.ics` }).click()
  URL.revokeObjectURL(url)
}

const PASOS = ['Fecha', 'Horario y mesa', 'Tus datos', 'Confirmar']

function Stepper({ paso, onIr }) {
  return (
    <ol className="stepper" aria-label="Progreso de la reserva">
      {PASOS.map((p, i) => {
        const estado = i < paso ? 'hecho' : i === paso ? 'actual' : 'pendiente'
        return (
          <li key={p} className={`stepper__paso stepper__paso--${estado}`} aria-current={i === paso ? 'step' : undefined}>
            <button type="button" disabled={i >= paso} onClick={() => onIr(i)}>
              <span className="stepper__circulo">{i < paso ? <Icono nombre="check" tam={14} /> : i + 1}</span>
              <span className="stepper__texto">{p}</span>
            </button>
            {i < PASOS.length - 1 && (
              <span className="stepper__linea">
                <span style={{ transform: `scaleX(${i < paso ? 1 : 0})` }} />
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}

export default function Reservar() {
  const { reservas, mesas, config } = useEstadoReservas()
  const { crear } = useAccionesReservas()
  const feriados = useFeriados()
  const toast = useToast()
  const ahora = useAhora()
  const [params] = useSearchParams()

  const [paso, setPaso] = useState(0)
  const [dir, setDir] = useState(1)
  const [fecha, setFecha] = useState(params.get('fecha') || hoyISO())
  const [personas, setPersonas] = useState(2)
  const [hora, setHora] = useState(params.get('hora') || '')
  const [mesaId, setMesaId] = useState('')
  const [cliente, setCliente] = useState({ nombre: '', telefono: '', email: '' })
  const [notas, setNotas] = useState('')
  const [errores, setErrores] = useState({})
  const [confirmada, setConfirmada] = useState(null)
  const [copiado, setCopiado] = useState(false)
  const tituloRef = useRef(null)
  const { clima } = useClimaDelDia(fecha)

  const disponibilidad = useMemo(
    () => disponibilidadDelDia(reservas, mesas, { fecha, personas, ahora }, config),
    [reservas, mesas, fecha, personas, ahora, config],
  )
  const libres = useMemo(
    () => (hora ? mesasDisponibles(reservas, mesas, { fecha, hora, personas }, config.duracion) : []),
    [reservas, mesas, fecha, hora, personas, config.duracion],
  )
  const idsLibres = useMemo(() => libres.map((m) => m.id), [libres])
  const marcasLlenas = useMemo(() => {
    // En el calendario del cliente se marcan los días con alta demanda
    const conteo = {}
    reservas.forEach((r) => r.estado !== 'cancelada' && (conteo[r.fecha] = (conteo[r.fecha] || 0) + 1))
    return conteo
  }, [reservas])

  // useEffect: evitar conflictos en tiempo real. Si otra persona (u otra pestaña)
  // ocupa el horario o la mesa elegida, se avisa y se limpia la selección.
  useEffect(() => {
    if (confirmada) return
    if (hora && !disponibilidad.find((h) => h.hora === hora && h.libres > 0)) {
      setHora('')
      setMesaId('')
      if (paso > 0) toast('Ese horario acaba de llenarse. Elige otro, por favor.', 'error')
      return
    }
    if (mesaId && !libres.some((m) => m.id === mesaId)) {
      setMesaId(libres[0]?.id ?? '')
      if (paso > 0) toast('La mesa elegida ya no está disponible; te sugerimos otra.', 'error')
    }
  }, [disponibilidad, libres, hora, mesaId, paso, confirmada, toast])

  // useEffect: sugerir automáticamente la mesa que mejor se ajusta al grupo
  useEffect(() => {
    if (hora && !mesaId && libres.length) setMesaId(libres[0].id)
  }, [hora, mesaId, libres])

  // useEffect: accesibilidad, mover el foco al título de cada paso
  useEffect(() => {
    tituloRef.current?.focus()
  }, [paso, confirmada])

  // useCallback: funciones estables para los componentes memorizados (React.memo)
  const elegirFecha = useCallback((f) => {
    setFecha(f)
    setHora('')
    setMesaId('')
  }, [])
  const elegirHora = useCallback((h) => {
    setHora(h)
    setMesaId('')
    setErrores({})
  }, [])

  const copiarCodigo = async () => {
    try {
      await navigator.clipboard.writeText(confirmada.codigo)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 1800)
    } catch {
      toast('No se pudo copiar. Anota el código, por favor.', 'error')
    }
  }

  const ir = (n) => {
    setDir(n > paso ? 1 : -1)
    setPaso(n)
    setErrores({})
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const siguiente = () => {
    if (paso === 1 && (!hora || !mesaId)) {
      setErrores({ paso: !hora ? 'Selecciona un horario.' : 'Selecciona una mesa.' })
      return
    }
    if (paso === 2) {
      const { errores: e } = validarReserva({ fecha, hora, mesaId, personas, cliente }, reservas, mesas, config, ahora)
      const deDatos = Object.fromEntries(Object.entries(e).filter(([k]) => ['nombre', 'telefono', 'email', 'general'].includes(k)))
      if (Object.keys(deDatos).length) {
        setErrores(deDatos)
        return
      }
    }
    ir(paso + 1)
  }

  const confirmar = () => {
    const res = crear({ fecha, hora, mesaId, personas, cliente, notas, origen: 'web' })
    if (!res.ok) {
      setErrores(res.errores)
      toast(Object.values(res.errores)[0], 'error')
      return
    }
    setConfirmada(res.reserva)
    toast('¡Reserva confirmada!')
  }

  const mesa = mesas.find((m) => m.id === mesaId)

  if (confirmada) {
    return (
      <section className="contenedor seccion exito">
        <motion.div className="exito__check" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}>
          <svg viewBox="0 0 52 52" width="72" height="72" aria-hidden="true">
            <motion.path d="M14 27l8 8 16-17" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.25, duration: 0.4 }} />
          </svg>
        </motion.div>
        <h1 ref={tituloRef} tabIndex={-1}>¡Te esperamos, {confirmada.cliente.nombre.split(' ')[0]}!</h1>
        <p className="texto-suave">Guarda tu código para consultar o cancelar.</p>
        <div className="exito__codigo-fila">
          <p className="exito__codigo" aria-label={`Código de reserva ${confirmada.codigo}`}>{confirmada.codigo}</p>
          <motion.button
            type="button"
            className={`btn btn--sm btn--fantasma copiar ${copiado ? 'copiar--ok' : ''}`}
            onClick={copiarCodigo}
            whileTap={{ scale: 0.92 }}
            aria-live="polite"
          >
            <Icono nombre={copiado ? 'check' : 'lista'} tam={16} />
            <span>{copiado ? '¡Copiado!' : 'Copiar código'}</span>
          </motion.button>
        </div>
        <dl className="resumen">
          <div><dt>Fecha</dt><dd>{formatoLargo(confirmada.fecha)}</dd></div>
          <div><dt>Hora</dt><dd>{confirmada.hora}</dd></div>
          <div><dt>Mesa</dt><dd>{mesa?.nombre} · {mesa?.zona}</dd></div>
          <div><dt>Personas</dt><dd>{confirmada.personas}</dd></div>
        </dl>
        <div className="hero__acciones centrado">
          <button type="button" className="btn btn--secundario btn--md" onClick={() => descargarICS(confirmada, mesa, config.duracion)}>
            <Icono nombre="calendario" tam={18} /> <span>Agregar a mi calendario</span>
          </button>
          <Link className="btn btn--secundario btn--md" to={`/mis-reservas?tel=${confirmada.cliente.telefono}`}>Ver mis reservas</Link>
          <Link className="btn btn--primario btn--md" to="/">Volver al inicio</Link>
        </div>
      </section>
    )
  }

  return (
    <section className="contenedor seccion reservar">
      <Stepper paso={paso} onIr={ir} />

      <div className="reservar__layout">
        <div className="tarjeta reservar__panel">
          <AnimatePresence mode="wait" custom={dir}>
            <motion.div
              key={paso}
              initial={{ opacity: 0, x: dir * 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir * -40 }}
              transition={{ duration: 0.22 }}
            >
              {paso === 0 && (
                <>
                  <h1 ref={tituloRef} tabIndex={-1} className="paso__titulo">¿Cuándo nos visitas?</h1>
                  <div className="paso0">
                    <Calendario valor={fecha} onSeleccionar={elegirFecha} minFecha={hoyISO()} maxFecha={sumarDias(hoyISO(), 60)} marcas={marcasLlenas} feriados={feriados} compacto />
                    <div className="paso0__lado">
                      <p className="etiqueta">Número de personas</p>
                      <Contador valor={personas} onCambiar={(n) => { setPersonas(n); setMesaId('') }} max={config.maxPersonas} etiqueta="Número de personas" />
                      <p className="campo__ayuda">Grupos de más de {config.maxPersonas}: llámanos.</p>
                      <p className="etiqueta mt">Fecha elegida</p>
                      <p className="fecha-elegida">{formatoLargo(fecha)}</p>
                      {feriados[fecha] && (
                        <p className="aviso aviso--feriado"><Icono nombre="bandera" tam={16} /> Feriado: {feriados[fecha]}. Hay más demanda, reserva con tiempo.</p>
                      )}
                    </div>
                  </div>
                </>
              )}

              {paso === 1 && (
                <>
                  <h1 ref={tituloRef} tabIndex={-1} className="paso__titulo">Elige horario y mesa</h1>
                  <p className="texto-suave">Cada reserva dura {config.duracion} minutos. Solo mostramos lo que está libre.</p>
                  <ClimaDia fecha={fecha} />
                  <SelectorHorario disponibilidad={disponibilidad} valor={hora} onSeleccionar={elegirHora} />
                  {disponibilidad.every((h) => h.libres === 0) && (
                    <p className="aviso aviso--error">No quedan horarios este día para {personas} personas. <button className="enlace" onClick={() => ir(0)}>Cambiar fecha</button></p>
                  )}
                  <AnimatePresence>
                    {hora && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                        <h2 className="subtitulo">Mesas a las {hora}</h2>
                        <MapaMesas mesas={mesas} disponiblesIds={idsLibres} personas={personas} valor={mesaId} onSeleccionar={setMesaId} zonaSugerida={clima?.zonaSugerida} />
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {errores.paso && <p className="aviso aviso--error" role="alert">{errores.paso}</p>}
                </>
              )}

              {paso === 2 && (
                <>
                  <h1 ref={tituloRef} tabIndex={-1} className="paso__titulo">¿A nombre de quién?</h1>
                  {errores.general && <p className="aviso aviso--error" role="alert">{errores.general}</p>}
                  <CamposCliente cliente={cliente} notas={notas} errores={errores} onCambiar={(c, n) => { setCliente(c); if (n !== undefined) setNotas(n) }} />
                </>
              )}

              {paso === 3 && (
                <>
                  <h1 ref={tituloRef} tabIndex={-1} className="paso__titulo">Revisa y confirma</h1>
                  {Object.keys(errores).length > 0 && <p className="aviso aviso--error" role="alert">{Object.values(errores)[0]}</p>}
                  <dl className="resumen">
                    <div><dt>Fecha</dt><dd>{formatoLargo(fecha)} <button className="enlace" onClick={() => ir(0)}>Cambiar</button></dd></div>
                    <div><dt>Hora</dt><dd>{hora} <button className="enlace" onClick={() => ir(1)}>Cambiar</button></dd></div>
                    <div><dt>Mesa</dt><dd>{mesa?.nombre} · {mesa?.zona} ({mesa?.capacidad} pers.)</dd></div>
                    <div><dt>Personas</dt><dd>{personas}</dd></div>
                    <div><dt>Nombre</dt><dd>{cliente.nombre} <button className="enlace" onClick={() => ir(2)}>Cambiar</button></dd></div>
                    <div><dt>Celular</dt><dd>{cliente.telefono}</dd></div>
                    {notas && <div><dt>Notas</dt><dd>{notas}</dd></div>}
                  </dl>
                  <p className="campo__ayuda">Tolerancia de 15 minutos. Puedes cancelar sin costo desde “Mis reservas”.</p>
                </>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="reservar__acciones">
            {paso > 0 ? (
              <Boton variante="fantasma" icono="izq" onClick={() => ir(paso - 1)}>Atrás</Boton>
            ) : (
              <span />
            )}
            {paso < 3 ? (
              <Boton onClick={siguiente} disabled={paso === 1 && !hora}>Continuar</Boton>
            ) : (
              <Boton icono="check" onClick={confirmar}>Confirmar reserva</Boton>
            )}
          </div>
        </div>

        <aside className="tarjeta reservar__resumen" aria-label="Resumen de tu reserva">
          <h2>Tu reserva</h2>
          <ul>
            <li><Icono nombre="calendario" tam={18} /> {formatoLargo(fecha)}</li>
            <li><Icono nombre="personas" tam={18} /> {personas} {personas === 1 ? 'persona' : 'personas'}</li>
            <li className={hora ? '' : 'pendiente'}><Icono nombre="reloj" tam={18} /> {hora || 'Horario por elegir'}</li>
            <li className={mesa ? '' : 'pendiente'}><Icono nombre="mesa" tam={18} /> {mesa ? `${mesa.nombre} · ${mesa.zona}` : 'Mesa por elegir'}</li>
          </ul>
        </aside>
      </div>
    </section>
  )
}
