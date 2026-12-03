import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react'
import { AccionesContext, ReservasContext } from './contextos.js'
import { ACCIONES, estadoInicial, reservasReducer } from './reservasReducer.js'
import { generarCodigo, generarId, validarReserva } from '../utils/reservas.js'
import { obtenerFuente } from '../servicios/fuenteDatos.js'
import { configurarEnvioRemoto, registrarEvento } from '../servicios/monitoreo.js'
import { datosDemo } from '../data/seed.js'

/**
 * Estado global de la aplicación (useReducer + Context API).
 * - Se conecta a la fuente de datos (Firebase o local) y recibe los cambios en tiempo real.
 * - Las acciones validan contra el estado más reciente (sin choques ni duplicados),
 *   actualizan la pantalla al instante (actualización optimista) y luego guardan en la base de datos.
 * - Prop "fuente": permite inyectar datos de prueba en Jest.
 */
export function ReservasProvider({ children, fuente: fuenteInyectada }) {
  const [estado, dispatch] = useReducer(reservasReducer, estadoInicial)

  // Referencias para que las acciones lean siempre el último estado sin recrearse
  const estadoRef = useRef(estado)
  const fuenteRef = useRef(null)
  useEffect(() => {
    estadoRef.current = estado
  }, [estado])

  // useEffect: suscripción en tiempo real a la base de datos (se cancela al desmontar)
  useEffect(() => {
    let activo = true
    let cancelar = () => {}

    async function conectar() {
      const fuente = fuenteInyectada ?? (await obtenerFuente())
      if (!activo) return
      fuenteRef.current = fuente
      if (fuente.registrarMonitoreo) configurarEnvioRemoto(fuente.registrarMonitoreo)
      dispatch({ type: ACCIONES.CONEXION, conexion: { modo: fuente.nombre } })

      const inicio = performance.now()
      let primeraCarga = true
      cancelar = fuente.suscribir(
        (datos) => {
          if (primeraCarga && datos.mesas?.length) {
            primeraCarga = false
            registrarEvento('sync', { modo: fuente.nombre, ms: Math.round(performance.now() - inicio) })
          }
          dispatch({ type: ACCIONES.SINCRONIZAR, datos })
        },
        (conexion) => dispatch({ type: ACCIONES.CONEXION, conexion }),
      )
    }

    conectar()
    return () => {
      activo = false
      cancelar()
    }
  }, [fuenteInyectada])

  /** Guarda en la base de datos; si falla, lo registra en el monitoreo */
  const persistir = useCallback((operacion) => {
    Promise.resolve(operacion).catch((e) => {
      registrarEvento('error', { origen: 'guardar', mensaje: e.message })
      dispatch({ type: ACCIONES.CONEXION, conexion: { estado: 'error', error: e.message } })
    })
  }, [])

  const guardarReserva = useCallback(
    (reserva) => {
      dispatch({ type: ACCIONES.GUARDAR_RESERVA, reserva })
      // Se actualiza la referencia al momento para que un doble clic no cree dos reservas
      const { reservas } = estadoRef.current
      estadoRef.current = { ...estadoRef.current, reservas: [...reservas.filter((r) => r.id !== reserva.id), reserva] }
      persistir(fuenteRef.current?.guardarReserva(reserva))
    },
    [persistir],
  )

  const crear = useCallback(
    (datos) => {
      const { reservas, mesas, config } = estadoRef.current
      const nueva = {
        ...datos,
        id: generarId(),
        codigo: generarCodigo(),
        estado: 'confirmada',
        creadaEn: new Date().toISOString(),
      }
      const { ok, errores } = validarReserva(nueva, reservas, mesas, config)
      if (!ok) return { ok, errores }
      guardarReserva(nueva)
      return { ok: true, reserva: nueva }
    },
    [guardarReserva],
  )

  const actualizar = useCallback(
    (id, cambios) => {
      const { reservas, mesas, config } = estadoRef.current
      const actual = reservas.find((r) => r.id === id)
      if (!actual) return { ok: false, errores: { general: 'La reserva no existe.' } }
      const editada = { ...actual, ...cambios, id }
      const { ok, errores } = validarReserva(editada, reservas, mesas, config)
      if (!ok) return { ok, errores }
      guardarReserva(editada)
      return { ok: true, reserva: editada }
    },
    [guardarReserva],
  )

  /** Cambia el estado y devuelve el anterior (para poder "Deshacer") */
  const cambiarEstado = useCallback(
    (id, nuevoEstado) => {
      const actual = estadoRef.current.reservas.find((r) => r.id === id)
      if (!actual) return null
      guardarReserva({ ...actual, estado: nuevoEstado })
      return actual.estado
    },
    [guardarReserva],
  )

  const guardarMesa = useCallback(
    (mesa) => {
      dispatch({ type: ACCIONES.GUARDAR_MESA, mesa })
      persistir(fuenteRef.current?.guardarMesa(mesa))
    },
    [persistir],
  )

  const agregarMesa = useCallback(
    ({ capacidad, zona }) => {
      const numeros = estadoRef.current.mesas.map((m) => Number(m.nombre.replace(/\D/g, '')) || 0)
      const num = Math.max(0, ...numeros) + 1
      guardarMesa({ id: `m${Date.now()}`, nombre: `Mesa ${num}`, capacidad: Number(capacidad), zona, activa: true })
    },
    [guardarMesa],
  )

  const alternarMesa = useCallback(
    (id) => {
      const mesa = estadoRef.current.mesas.find((m) => m.id === id)
      if (mesa) guardarMesa({ ...mesa, activa: mesa.activa === false })
    },
    [guardarMesa],
  )

  const setConfig = useCallback(
    (config) => {
      dispatch({ type: ACCIONES.GUARDAR_CONFIG, config })
      persistir(fuenteRef.current?.guardarConfig(config))
    },
    [persistir],
  )

  const restablecerDemo = useCallback(() => {
    const datos = datosDemo()
    dispatch({ type: ACCIONES.SINCRONIZAR, datos })
    persistir(fuenteRef.current?.restablecer(datos))
  }, [persistir])

  // Las acciones no dependen del estado → este objeto se crea una sola vez
  const acciones = useMemo(
    () => ({ crear, actualizar, cambiarEstado, agregarMesa, alternarMesa, setConfig, restablecerDemo }),
    [crear, actualizar, cambiarEstado, agregarMesa, alternarMesa, setConfig, restablecerDemo],
  )

  return (
    <AccionesContext.Provider value={acciones}>
      <ReservasContext.Provider value={estado}>{children}</ReservasContext.Provider>
    </AccionesContext.Provider>
  )
}
