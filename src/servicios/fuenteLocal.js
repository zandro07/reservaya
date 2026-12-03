// Fuente de datos LOCAL (sin backend): localStorage + BroadcastChannel.
// Se usa cuando no hay claves de Firebase en el .env (modo demo / sin internet).
// Implementa la misma interfaz que fuenteFirebase.js, así el resto de la app
// no sabe de dónde vienen los datos (patrón repositorio / adaptador).
import { datosDemo } from '../data/seed.js'

export const CLAVES = {
  reservas: 'reservaya:reservas',
  mesas: 'reservaya:mesas',
  config: 'reservaya:config',
  version: 'reservaya:datos-version',
}
// Si cambia la estructura de los datos se sube este número y se regeneran los datos demo
const VERSION_DATOS = '2'

function leer(storage, clave, porDefecto) {
  try {
    const t = storage.getItem(clave)
    return t === null ? porDefecto : JSON.parse(t)
  } catch {
    return porDefecto
  }
}

function escribir(storage, clave, valor) {
  try {
    storage.setItem(clave, JSON.stringify(valor))
  } catch {
    /* modo privado o cuota llena: la app sigue funcionando en memoria */
  }
}

export function crearFuenteLocal({ storage = globalThis.localStorage, nombreCanal = 'reservaya' } = {}) {
  // BroadcastChannel avisa a las otras pestañas abiertas en el mismo navegador (tiempo real local)
  const canal = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(nombreCanal) : null
  canal?.unref?.() // en Node (pruebas) no mantiene vivo el proceso; en el navegador no existe

  const leerTodo = () => ({
    reservas: leer(storage, CLAVES.reservas, []),
    mesas: leer(storage, CLAVES.mesas, []),
    config: leer(storage, CLAVES.config, null),
  })

  const guardarTodo = ({ reservas, mesas, config }) => {
    escribir(storage, CLAVES.reservas, reservas)
    escribir(storage, CLAVES.mesas, mesas)
    escribir(storage, CLAVES.config, config)
    escribir(storage, CLAVES.version, VERSION_DATOS)
  }

  const asegurarDatos = () => {
    const version = leer(storage, CLAVES.version, null)
    if (version !== VERSION_DATOS || leer(storage, CLAVES.mesas, []).length === 0) guardarTodo(datosDemo())
  }

  // El mensaje lleva los datos: en Chrome el localStorage de otra pestaña se actualiza
  // con un pequeño retraso, así que no conviene releerlo al recibir el aviso
  const avisar = (parcial) => canal?.postMessage({ parcial, en: Date.now() })

  const upsert = (lista, item) => {
    const i = lista.findIndex((x) => x.id === item.id)
    if (i >= 0) lista[i] = item
    else lista.push(item)
    return lista
  }

  return {
    nombre: 'local',

    suscribir(alCambiar, alEstado = () => {}) {
      asegurarDatos()
      const recargar = () => {
        alCambiar(leerTodo())
        alEstado({ estado: 'local', ultimaSync: Date.now() })
      }
      recargar()

      const alMensaje = (e) => {
        alCambiar(e.data.parcial)
        alEstado({ estado: 'local', ultimaSync: Date.now() })
      }
      // Sin BroadcastChannel (navegadores antiguos) se usa el evento "storage"
      const alStorage = (e) => Object.values(CLAVES).includes(e.key) && recargar()
      if (canal) canal.addEventListener('message', alMensaje)
      else globalThis.addEventListener?.('storage', alStorage)

      return () => {
        if (canal) canal.removeEventListener('message', alMensaje)
        else globalThis.removeEventListener?.('storage', alStorage)
      }
    },

    async guardarReserva(reserva) {
      const reservas = upsert(leer(storage, CLAVES.reservas, []), reserva)
      escribir(storage, CLAVES.reservas, reservas)
      avisar({ reservas })
    },

    async guardarMesa(mesa) {
      const mesas = upsert(leer(storage, CLAVES.mesas, []), mesa)
      escribir(storage, CLAVES.mesas, mesas)
      avisar({ mesas })
    },

    async guardarConfig(config) {
      escribir(storage, CLAVES.config, config)
      avisar({ config })
    },

    async restablecer(datos) {
      guardarTodo(datos)
      avisar(datos)
    },
  }
}
