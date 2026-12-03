// Fuente de datos en la NUBE: Cloud Firestore (Firebase).
// onSnapshot mantiene una conexión abierta: cuando cualquier dispositivo crea,
// edita o cancela una reserva, todos los demás reciben el cambio en tiempo real.
// Este archivo se carga con import() dinámico solo si hay claves en el .env,
// así el SDK de Firebase no pesa en la carga inicial (code splitting).
import { initializeApp } from 'firebase/app'
import {
  addDoc,
  collection,
  doc,
  getDocs,
  getFirestore,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore'
import { FIREBASE_CONFIG } from './entorno.js'

let db = null

function obtenerDb() {
  if (db) return db
  const app = initializeApp(FIREBASE_CONFIG)
  try {
    // Caché persistente: la app sigue funcionando sin internet y sincroniza al volver
    db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })
  } catch {
    db = getFirestore(app)
  }
  return db
}

// Firestore no acepta valores undefined
const limpiar = (obj) => JSON.parse(JSON.stringify(obj))
const porId = (a, b) => a.id.localeCompare(b.id, undefined, { numeric: true })

/** Ejecuta operaciones en lotes de máximo 450 (límite de Firestore: 500 por lote) */
async function enLotes(db, operaciones) {
  for (let i = 0; i < operaciones.length; i += 450) {
    const lote = writeBatch(db)
    operaciones.slice(i, i + 450).forEach((op) => op(lote))
    await lote.commit()
  }
}

export function crearFuenteFirebase({ datosIniciales }) {
  const db = obtenerDb()
  const colReservas = collection(db, 'reservas')
  const colMesas = collection(db, 'mesas')
  const refConfig = doc(db, 'ajustes', 'general')

  const sembrar = ({ reservas, mesas, config }) =>
    enLotes(db, [
      ...mesas.map((m) => (l) => l.set(doc(colMesas, m.id), limpiar(m))),
      ...reservas.map((r) => (l) => l.set(doc(colReservas, r.id), limpiar(r))),
      (l) => l.set(refConfig, limpiar(config)),
    ])

  return {
    nombre: 'firebase',

    suscribir(alCambiar, alEstado = () => {}) {
      let sembrando = false
      const informar = (snap) =>
        alEstado({
          // fromCache = los datos vienen de la caché local porque no hay conexión con el servidor
          estado: snap.metadata.fromCache ? 'sin-conexion' : 'en-linea',
          pendientes: snap.metadata.hasPendingWrites,
          ultimaSync: Date.now(),
        })
      const alError = (e) => alEstado({ estado: 'error', error: e.message, ultimaSync: Date.now() })

      const cancelarReservas = onSnapshot(
        colReservas,
        { includeMetadataChanges: true },
        (snap) => {
          alCambiar({ reservas: snap.docs.map((d) => d.data()) })
          informar(snap)
        },
        alError,
      )

      const cancelarMesas = onSnapshot(
        colMesas,
        { includeMetadataChanges: true },
        (snap) => {
          // Primera vez: la base de datos está vacía → se cargan los datos de demostración
          if (snap.empty && !snap.metadata.fromCache) {
            if (!sembrando) {
              sembrando = true
              sembrar(datosIniciales()).catch(alError)
            }
            return
          }
          alCambiar({ mesas: snap.docs.map((d) => d.data()).sort(porId) })
        },
        alError,
      )

      const cancelarConfig = onSnapshot(refConfig, (s) => s.exists() && alCambiar({ config: s.data() }), alError)

      return () => {
        cancelarReservas()
        cancelarMesas()
        cancelarConfig()
      }
    },

    guardarReserva: (r) => setDoc(doc(colReservas, r.id), limpiar(r)),
    guardarMesa: (m) => setDoc(doc(colMesas, m.id), limpiar(m)),
    guardarConfig: (c) => setDoc(refConfig, limpiar(c)),

    async restablecer(datos) {
      const [reservas, mesas] = await Promise.all([getDocs(colReservas), getDocs(colMesas)])
      await enLotes(db, [...reservas.docs, ...mesas.docs].map((d) => (l) => l.delete(d.ref)))
      await sembrar(datos)
    },

    /** Monitoreo: guarda errores de los usuarios en la colección "monitoreo" */
    registrarMonitoreo: (evento) => addDoc(collection(db, 'monitoreo'), { ...limpiar(evento), creadoEn: serverTimestamp() }),
  }
}
