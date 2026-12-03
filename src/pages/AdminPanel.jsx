import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useAccionesReservas, useEstadoReservas, useToast } from '../context/contextos.js'
import { ESTADOS, ocupacionDelDia, vencioTolerancia } from '../utils/reservas.js'
import { formatoLargo, hoyISO, sumarDias } from '../utils/fechas.js'
import { cerrarSesion } from '../utils/sesion.js'
import { useLocalStorage } from '../hooks/useLocalStorage.js'
import { useFeriados } from '../hooks/useApisExternas.js'
import { Calendario } from '../components/Calendario.jsx'
import { AgendaDia } from '../components/AgendaDia.jsx'
import { ListaReservas } from '../components/ListaReservas.jsx'
import { FormularioReserva } from '../components/FormularioReserva.jsx'
import { ClimaDia } from '../components/ClimaDia.jsx'
import { PanelAjustes } from '../components/admin/PanelAjustes.jsx'
import { EstadoConexion } from '../components/admin/EstadoSistema.jsx'
import { Modal } from '../components/ui/Modal.jsx'
import { Boton } from '../components/ui/Boton.jsx'
import { Icono } from '../components/ui/Icono.jsx'
import { CargandoPagina } from '../components/ui/Esqueleto.jsx'
import { Insignia, TarjetaDato } from '../components/ui/Basicos.jsx'

// Los reportes (gráficos) se descargan solo cuando el administrador abre esa pestaña
const Reportes = lazy(() => import('./admin/Reportes.jsx'))

const PESTANAS = [
  { id: 'calendario', texto: 'Calendario', icono: 'calendario' },
  { id: 'reservas', texto: 'Reservas', icono: 'lista' },
  { id: 'reportes', texto: 'Reportes', icono: 'grafico' },
  { id: 'ajustes', texto: 'Mesas y ajustes', icono: 'mesa' },
]

export default function AdminPanel() {
  const { reservas, mesas, config } = useEstadoReservas()
  const { crear, actualizar, cambiarEstado } = useAccionesReservas()
  const toast = useToast()
  const navigate = useNavigate()
  const feriados = useFeriados()
  // useLocalStorage: recuerda la última pestaña abierta por el administrador
  const [pestana, setPestana] = useLocalStorage('reservaya:admin:pestana', 'calendario')
  const [fecha, setFecha] = useState(hoyISO())
  const [formulario, setFormulario] = useState(null) // { inicial } | null
  const [detalle, setDetalle] = useState(null)

  // useEffect: aviso en tiempo real cuando llega una reserva web desde otro dispositivo o pestaña
  const idsConocidos = useRef(null)
  useEffect(() => {
    const ids = new Set(reservas.map((r) => r.id))
    if (idsConocidos.current) {
      const nuevas = reservas.filter((r) => !idsConocidos.current.has(r.id) && r.origen === 'web')
      nuevas.forEach((r) => toast(`Nueva reserva web: ${r.cliente.nombre} · ${r.hora}`, 'info'))
    }
    idsConocidos.current = ids
  }, [reservas, toast])

  const hoy = hoyISO()
  const stats = useMemo(() => {
    const activasHoy = reservas.filter((r) => r.fecha === hoy && r.estado !== 'cancelada')
    const semana = reservas.filter((r) => r.fecha >= hoy && r.fecha <= sumarDias(hoy, 6) && r.estado !== 'cancelada')
    const porAtender = reservas.filter((r) => vencioTolerancia(r)).length
    return {
      hoy: activasHoy.length,
      personas: activasHoy.reduce((s, r) => s + r.personas, 0),
      ocupacion: ocupacionDelDia(reservas.filter((r) => r.fecha === hoy), mesas, hoy, config),
      semana: semana.length,
      porAtender,
    }
  }, [reservas, mesas, config, hoy])

  const marcas = useMemo(() => {
    const m = {}
    reservas.forEach((r) => r.estado !== 'cancelada' && (m[r.fecha] = (m[r.fecha] || 0) + 1))
    return m
  }, [reservas])

  const delDia = useMemo(() => reservas.filter((r) => r.fecha === fecha), [reservas, fecha])
  const ocupacionDia = useMemo(() => ocupacionDelDia(delDia, mesas, fecha, config), [delDia, mesas, fecha, config])

  const guardar = useCallback(
    (datos) => {
      const id = formulario?.inicial?.id
      const res = id ? actualizar(id, datos) : crear(datos)
      if (res.ok) {
        toast(id ? 'Reserva actualizada' : `Reserva ${res.reserva.codigo} registrada`)
        setFormulario(null)
        setFecha(res.reserva.fecha)
      }
      return res
    },
    [formulario, actualizar, crear, toast],
  )

  // Cambiar estado con opción "Deshacer" (microinteracción de recuperación ante errores)
  const cambiar = useCallback(
    (r, estado) => {
      const anterior = cambiarEstado(r.id, estado)
      const reversible = ['cancelada', 'no_asistio'].includes(estado)
      // Deshacer una cancelación vuelve a validar (la mesa pudo ocuparse en esos segundos)
      const deshacer = () => {
        if (estado !== 'cancelada') return cambiarEstado(r.id, anterior)
        const res = actualizar(r.id, { estado: anterior })
        if (!res.ok) toast(`No se pudo deshacer: ${Object.values(res.errores)[0]}`, 'error')
      }
      toast(`${r.cliente.nombre}: ${ESTADOS[estado].etiqueta.toLowerCase()}`, reversible ? 'error' : 'ok', {
        accion: reversible && anterior ? { texto: 'Deshacer', alHacer: deshacer } : undefined,
      })
      setDetalle(null)
    },
    [cambiarEstado, actualizar, toast],
  )

  // Arrastrar y soltar en la agenda = reprogramar
  const mover = useCallback(
    (r, destino) => {
      const antes = { mesaId: r.mesaId, hora: r.hora }
      const res = actualizar(r.id, destino)
      if (!res.ok) return toast(Object.values(res.errores)[0], 'error')
      const mesa = mesas.find((m) => m.id === destino.mesaId)
      toast(`${r.cliente.nombre} movida a ${mesa?.nombre} · ${destino.hora}`, 'ok', {
        accion: { texto: 'Deshacer', alHacer: () => actualizar(r.id, antes) },
      })
    },
    [actualizar, mesas, toast],
  )
  const movimientoInvalido = useCallback((motivo) => toast(`No se puede mover: ${motivo}`, 'error'), [toast])
  const abrirVacio = useCallback(({ hora, mesaId }) => setFormulario({ inicial: { fecha, hora, mesaId } }), [fecha])
  const cerrarFormulario = useCallback(() => setFormulario(null), [])
  const cerrarDetalle = useCallback(() => setDetalle(null), [])
  const editar = useCallback((r) => setFormulario({ inicial: r }), [])

  const salir = () => {
    cerrarSesion()
    navigate('/admin')
  }

  const mesaDe = (id) => mesas.find((m) => m.id === id)

  return (
    <section className="contenedor seccion admin">
      <header className="admin__cabecera">
        <div>
          <EstadoConexion />
          <h1>Panel de reservas</h1>
        </div>
        <div className="admin__botones">
          <Boton icono="mas" onClick={() => setFormulario({ inicial: { fecha } })}>Nueva reserva</Boton>
          <Boton variante="fantasma" icono="salir" onClick={salir} aria-label="Cerrar sesión" />
        </div>
      </header>

      <div className="datos">
        <TarjetaDato icono="calendario" etiqueta="Reservas hoy" valor={stats.hoy} detalle={`${stats.personas} comensales`} />
        <TarjetaDato icono="grafico" etiqueta="Ocupación hoy" valor={`${stats.ocupacion}%`} detalle="mesa-horario ocupados" />
        <TarjetaDato icono="lista" etiqueta="Próximos 7 días" valor={stats.semana} detalle="reservas activas" />
        <TarjetaDato icono="ausente" etiqueta="Por confirmar llegada" valor={stats.porAtender} detalle="pasó la tolerancia de 15 min" />
      </div>

      <div className="pestanas" role="tablist">
        {PESTANAS.map((p) => (
          <button key={p.id} role="tab" aria-selected={pestana === p.id} className={pestana === p.id ? 'activo' : ''} onClick={() => setPestana(p.id)}>
            <Icono nombre={p.icono} tam={18} />
            <span>{p.texto}</span>
            {pestana === p.id && <motion.span layoutId="pestana-activa" className="pestanas__linea" />}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={pestana} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
          {pestana === 'calendario' && (
            <div className="admin__calendario">
              <div className="tarjeta">
                <Calendario valor={fecha} onSeleccionar={setFecha} marcas={marcas} feriados={feriados} />
              </div>
              <div className="tarjeta admin__dia">
                <div className="admin__dia-cabecera">
                  <div>
                    <h2 className="subtitulo">{formatoLargo(fecha)}</h2>
                    <p className="texto-suave">
                      {delDia.filter((r) => r.estado !== 'cancelada').length} reservas · ocupación {ocupacionDia}%
                      {feriados[fecha] && <span className="etiqueta-feriado"><Icono nombre="bandera" tam={14} /> Feriado: {feriados[fecha]}</span>}
                    </p>
                  </div>
                  <div className="admin__dia-nav">
                    <button className="btn-icono" onClick={() => setFecha(sumarDias(fecha, -1))} aria-label="Día anterior"><Icono nombre="izq" /></button>
                    <button className="btn btn--fantasma btn--sm" onClick={() => setFecha(hoy)}>Hoy</button>
                    <button className="btn-icono" onClick={() => setFecha(sumarDias(fecha, 1))} aria-label="Día siguiente"><Icono nombre="der" /></button>
                  </div>
                </div>
                <ClimaDia fecha={fecha} compacto />
                <AgendaDia
                  fecha={fecha}
                  reservas={reservas}
                  mesas={mesas}
                  config={config}
                  onSeleccionar={setDetalle}
                  onVacio={fecha >= hoy ? abrirVacio : undefined}
                  onMover={mover}
                  onMovimientoInvalido={movimientoInvalido}
                />
                <p className="campo__ayuda">
                  <Icono nombre="mover" tam={14} /> Arrastra un bloque para cambiar la mesa u hora. Toca un espacio vacío para registrar una reserva o un bloque para ver el detalle.
                </p>
              </div>
            </div>
          )}

          {pestana === 'reservas' && (
            <div className="tarjeta">
              <ListaReservas reservas={reservas} mesas={mesas} modo="admin" onEditar={editar} onCambiarEstado={cambiar} />
            </div>
          )}

          {pestana === 'reportes' && (
            <Suspense fallback={<CargandoPagina texto="Preparando reportes…" />}>
              <Reportes />
            </Suspense>
          )}

          {pestana === 'ajustes' && <PanelAjustes />}
        </motion.div>
      </AnimatePresence>

      <Modal abierto={!!formulario} onCerrar={cerrarFormulario} titulo={formulario?.inicial?.id ? 'Editar reserva' : 'Nueva reserva'} ancho={680}>
        {formulario && <FormularioReserva inicial={formulario.inicial} onGuardar={guardar} onCancelar={cerrarFormulario} />}
      </Modal>

      <Modal abierto={!!detalle} onCerrar={cerrarDetalle} titulo="Detalle de reserva" ancho={440}>
        {detalle && (
          <>
            <p className="detalle__nombre">{detalle.cliente.nombre} <Insignia estado={detalle.estado} /></p>
            <dl className="resumen">
              <div><dt>Código</dt><dd>#{detalle.codigo}</dd></div>
              <div><dt>Fecha</dt><dd>{formatoLargo(detalle.fecha)}</dd></div>
              <div><dt>Hora</dt><dd>{detalle.hora}</dd></div>
              <div><dt>Mesa</dt><dd>{mesaDe(detalle.mesaId)?.nombre} · {mesaDe(detalle.mesaId)?.zona}</dd></div>
              <div><dt>Personas</dt><dd>{detalle.personas}</dd></div>
              <div><dt>Celular</dt><dd>{detalle.cliente.telefono}</dd></div>
              <div><dt>Canal</dt><dd>{detalle.origen === 'web' ? 'Web (cliente)' : 'Recepción'}</dd></div>
              {detalle.notas && <div><dt>Notas</dt><dd>{detalle.notas}</dd></div>}
            </dl>
            <div className="formulario__acciones">
              {detalle.estado === 'confirmada' && vencioTolerancia(detalle) && (
                <Boton variante="fantasma" icono="ausente" onClick={() => cambiar(detalle, 'no_asistio')}>No asistió</Boton>
              )}
              {detalle.estado === 'confirmada' && !vencioTolerancia(detalle) && (
                <>
                  <Boton variante="peligro" icono="x" onClick={() => cambiar(detalle, 'cancelada')}>Cancelar</Boton>
                  <Boton variante="secundario" icono="editar" onClick={() => { setFormulario({ inicial: detalle }); setDetalle(null) }}>Editar</Boton>
                </>
              )}
              {detalle.estado === 'confirmada' && <Boton icono="check" onClick={() => cambiar(detalle, 'llego')}>Llegó</Boton>}
              {detalle.estado === 'llego' && <Boton onClick={() => cambiar(detalle, 'completada')}>Finalizar</Boton>}
            </div>
          </>
        )}
      </Modal>
    </section>
  )
}
