// Monitoreo continuo de la aplicación en el navegador del usuario:
//  - Errores de JavaScript y promesas rechazadas (y errores capturados por ErrorBoundary)
//  - Métricas Web Vitals: LCP (carga), CLS (estabilidad visual), INP (respuesta a la interacción)
//  - Tiempo de sincronización con la base de datos
// Los eventos se guardan en localStorage (últimos 50) y, si hay Firebase,
// los errores también se envían a la colección "monitoreo" para revisarlos en la consola.

const CLAVE = 'reservaya:monitoreo'
const MAX_EVENTOS = 50

// Umbrales oficiales de Web Vitals (bueno / necesita mejorar)
export const UMBRALES = {
  LCP: { bueno: 2500, mejorar: 4000, unidad: 'ms' },
  CLS: { bueno: 0.1, mejorar: 0.25, unidad: '' },
  INP: { bueno: 200, mejorar: 500, unidad: 'ms' },
}

let enviarRemoto = null
const oyentes = new Set()
const metricas = {}
let iniciado = false

function leerEventos() {
  try {
    return JSON.parse(globalThis.localStorage?.getItem(CLAVE) || '[]')
  } catch {
    return []
  }
}

function notificar() {
  const resumen = obtenerResumen()
  oyentes.forEach((o) => o(resumen))
}

export function registrarEvento(tipo, datos = {}) {
  const evento = { tipo, ...datos, ruta: globalThis.location?.pathname, en: new Date().toISOString() }
  const eventos = [...leerEventos(), evento].slice(-MAX_EVENTOS)
  try {
    globalThis.localStorage?.setItem(CLAVE, JSON.stringify(eventos))
  } catch {
    /* sin almacenamiento */
  }
  if (tipo === 'error') {
    console.error('[monitoreo]', evento)
    enviarRemoto?.(evento)?.catch?.(() => {})
  }
  notificar()
  return evento
}

export function registrarMetrica(nombre, valor) {
  metricas[nombre] = Math.round(nombre === 'CLS' ? valor * 1000 : valor) / (nombre === 'CLS' ? 1000 : 1)
  notificar()
}

/** Califica una métrica: 'bueno' | 'mejorar' | 'malo' */
export function calificar(nombre, valor) {
  const u = UMBRALES[nombre]
  if (!u || valor == null) return 'sin-dato'
  if (valor <= u.bueno) return 'bueno'
  if (valor <= u.mejorar) return 'mejorar'
  return 'malo'
}

export function obtenerResumen() {
  const eventos = leerEventos()
  return {
    metricas: { ...metricas },
    errores: eventos.filter((e) => e.tipo === 'error').reverse(),
    eventos: eventos.reverse(),
  }
}

export function suscribirMonitoreo(fn) {
  oyentes.add(fn)
  return () => oyentes.delete(fn)
}

export function configurarEnvioRemoto(fn) {
  enviarRemoto = fn
}

export function limpiarMonitoreo() {
  try {
    globalThis.localStorage?.removeItem(CLAVE)
  } catch {
    /* nada */
  }
  notificar()
}

function observar(tipo, alEntrada) {
  try {
    const po = new PerformanceObserver((lista) => lista.getEntries().forEach(alEntrada))
    po.observe({ type: tipo, buffered: true })
  } catch {
    /* el navegador no soporta esta métrica */
  }
}

/** Se llama una sola vez en main.jsx */
export function iniciarMonitoreo() {
  if (iniciado || typeof window === 'undefined') return
  iniciado = true

  window.addEventListener('error', (e) => registrarEvento('error', { origen: 'window', mensaje: e.message }))
  window.addEventListener('unhandledrejection', (e) =>
    registrarEvento('error', { origen: 'promesa', mensaje: String(e.reason?.message || e.reason) }),
  )

  if (typeof PerformanceObserver === 'undefined') return

  // LCP: cuánto tarda en pintarse el elemento principal
  observar('largest-contentful-paint', (e) => registrarMetrica('LCP', e.startTime))

  // CLS: suma de saltos de diseño inesperados
  let cls = 0
  observar('layout-shift', (e) => {
    if (!e.hadRecentInput) {
      cls += e.value
      registrarMetrica('CLS', cls)
    }
  })

  // INP (aproximado): la interacción más lenta del usuario
  let peor = 0
  observar('event', (e) => {
    if (e.interactionId && e.duration > peor) {
      peor = e.duration
      registrarMetrica('INP', peor)
    }
  })
}
