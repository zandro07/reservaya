// Elige de dónde vienen los datos:
//  - Firebase (nube, tiempo real entre dispositivos) si hay claves en .env
//  - localStorage (demo sin backend, tiempo real entre pestañas) si no hay
import { FIREBASE_ACTIVO } from './entorno.js'
import { crearFuenteLocal } from './fuenteLocal.js'
import { registrarEvento } from './monitoreo.js'
import { datosDemo } from '../data/seed.js'

let promesa = null

export function obtenerFuente() {
  if (promesa) return promesa
  promesa = FIREBASE_ACTIVO
    ? import('./fuenteFirebase.js')
        .then((m) => m.crearFuenteFirebase({ datosIniciales: datosDemo }))
        .catch((error) => {
          // Si Firebase falla al iniciar, la app no se cae: pasa a modo local
          registrarEvento('error', { origen: 'firebase-init', mensaje: error.message })
          return crearFuenteLocal()
        })
    : Promise.resolve(crearFuenteLocal())
  return promesa
}
