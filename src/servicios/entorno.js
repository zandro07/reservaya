// Único archivo que lee import.meta.env (variables de Vite).
// Así el resto del código no depende de Vite y Jest puede reemplazarlo
// por src/servicios/__mocks__/entorno.js (ver jest.config.cjs).

const env = import.meta.env

export const FIREBASE_CONFIG = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}

/** Firebase se activa solo si están las claves mínimas en el archivo .env */
export const FIREBASE_ACTIVO = Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId)

/** Ruta base (en GitHub Pages es /nombre-del-repo/) */
export const BASE = env.BASE_URL || '/'

export const VERSION = env.VITE_APP_VERSION || 'dev'
export const MODO = env.MODE || 'development'
