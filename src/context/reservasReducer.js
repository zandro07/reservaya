// Estado global con useReducer: todas las modificaciones pasan por acciones
// con nombre (como un registro de "qué pasó"), lo que hace el flujo de datos
// predecible y fácil de probar (ver reservasReducer.test.js).
import { CONFIG_INICIAL } from '../utils/reservas.js'

export const ACCIONES = {
  SINCRONIZAR: 'datos/sincronizar', // llegan datos de la base de datos (tiempo real)
  CONEXION: 'datos/conexion', // cambia el estado de la conexión
  GUARDAR_RESERVA: 'reserva/guardar', // crear o editar (actualización optimista)
  CAMBIAR_ESTADO: 'reserva/estado', // confirmada → llegó → completada / cancelada / no asistió
  GUARDAR_MESA: 'mesa/guardar',
  GUARDAR_CONFIG: 'config/guardar',
}

export const estadoInicial = {
  reservas: [],
  mesas: [],
  config: CONFIG_INICIAL,
  cargando: true,
  conexion: { modo: 'local', estado: 'conectando', ultimaSync: null, pendientes: false },
}

const reemplazar = (lista, item) =>
  lista.some((x) => x.id === item.id) ? lista.map((x) => (x.id === item.id ? item : x)) : [...lista, item]

export function reservasReducer(estado, accion) {
  switch (accion.type) {
    case ACCIONES.SINCRONIZAR: {
      const { reservas, mesas, config } = accion.datos
      return {
        ...estado,
        reservas: reservas ?? estado.reservas,
        mesas: mesas ?? estado.mesas,
        config: config ?? estado.config,
        // Termina de cargar cuando ya hay mesas (la base de datos ya respondió)
        cargando: estado.cargando && !(mesas ?? estado.mesas).length,
      }
    }
    case ACCIONES.CONEXION:
      return { ...estado, conexion: { ...estado.conexion, ...accion.conexion } }

    case ACCIONES.GUARDAR_RESERVA:
      return { ...estado, reservas: reemplazar(estado.reservas, accion.reserva) }

    case ACCIONES.CAMBIAR_ESTADO:
      return {
        ...estado,
        reservas: estado.reservas.map((r) => (r.id === accion.id ? { ...r, estado: accion.estado } : r)),
      }

    case ACCIONES.GUARDAR_MESA:
      return { ...estado, mesas: reemplazar(estado.mesas, accion.mesa) }

    case ACCIONES.GUARDAR_CONFIG:
      return { ...estado, config: accion.config }

    default:
      throw new Error(`Acción desconocida: ${accion.type}`)
  }
}
