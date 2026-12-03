// Integración con APIs externas públicas (sin clave):
//  - Open-Meteo: pronóstico del clima en Lima hasta 16 días → sugerir Salón o Terraza
//  - Nager.Date: feriados nacionales del Perú → marcar días de alta demanda en el calendario
// Las respuestas se guardan en caché (localStorage) para no repetir llamadas.

const LIMA = { lat: -12.05, lon: -77.04 }
export const URL_CLIMA =
  `https://api.open-meteo.com/v1/forecast?latitude=${LIMA.lat}&longitude=${LIMA.lon}` +
  '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
  '&timezone=America%2FLima&forecast_days=16'
export const urlFeriados = (anio) => `https://date.nager.at/api/v3/PublicHolidays/${anio}/PE`

const UNA_HORA = 60 * 60 * 1000

// Peticiones en curso: si dos componentes piden la misma URL a la vez, se hace una sola llamada
const enCurso = new Map()

/** fetch con caché en localStorage y tiempo de vida (ttl) */
export async function fetchConCache(url, { ttl = UNA_HORA } = {}) {
  const clave = `reservaya:cache:${url}`
  try {
    const guardado = JSON.parse(globalThis.localStorage?.getItem(clave) || 'null')
    if (guardado && Date.now() - guardado.en < ttl) return guardado.datos
  } catch {
    /* caché corrupta: se vuelve a pedir */
  }
  if (enCurso.has(url)) return enCurso.get(url)
  const promesa = fetch(url)
    .then((resp) => {
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
      return resp.json()
    })
    .then((datos) => {
      try {
        globalThis.localStorage?.setItem(clave, JSON.stringify({ en: Date.now(), datos }))
      } catch {
        /* sin espacio */
      }
      return datos
    })
    .finally(() => enCurso.delete(url))
  enCurso.set(url, promesa)
  return promesa
}

// Códigos de clima WMO agrupados en descripciones simples
export function describirClima(codigo) {
  if (codigo === 0) return { texto: 'Despejado', icono: 'sol' }
  if (codigo <= 2) return { texto: 'Parcialmente nublado', icono: 'solNube' }
  if (codigo === 3) return { texto: 'Nublado', icono: 'nube' }
  if (codigo <= 48) return { texto: 'Neblina', icono: 'nube' }
  if (codigo <= 57) return { texto: 'Garúa', icono: 'lluvia' }
  if (codigo <= 67 || (codigo >= 80 && codigo <= 82)) return { texto: 'Lluvia', icono: 'lluvia' }
  return { texto: 'Tormenta', icono: 'lluvia' }
}

/** Convierte la respuesta de Open-Meteo en un mapa { 'YYYY-MM-DD': pronóstico } */
export function procesarClima(json) {
  const d = json?.daily
  if (!d?.time) return {}
  return Object.fromEntries(
    d.time.map((fecha, i) => {
      const codigo = d.weather_code[i]
      const lluvia = d.precipitation_probability_max?.[i] ?? 0
      const max = Math.round(d.temperature_2m_max[i])
      const min = Math.round(d.temperature_2m_min[i])
      // Regla de negocio: la terraza se recomienda si no se espera lluvia y no hace frío
      const terraza = lluvia < 30 && codigo <= 3 && max >= 18
      return [fecha, { fecha, codigo, max, min, lluvia, ...describirClima(codigo), zonaSugerida: terraza ? 'Terraza' : 'Salón' }]
    }),
  )
}

export async function obtenerPronostico() {
  return procesarClima(await fetchConCache(URL_CLIMA, { ttl: UNA_HORA }))
}

// Feriados fijos del Perú: respaldo si la API no responde
const FERIADOS_FIJOS = [
  ['01-01', 'Año Nuevo'],
  ['05-01', 'Día del Trabajo'],
  ['06-07', 'Batalla de Arica y Día de la Bandera'],
  ['06-29', 'San Pedro y San Pablo'],
  ['07-23', 'Día de la Fuerza Aérea del Perú'],
  ['07-28', 'Fiestas Patrias'],
  ['07-29', 'Fiestas Patrias'],
  ['08-06', 'Batalla de Junín'],
  ['08-30', 'Santa Rosa de Lima'],
  ['10-08', 'Combate de Angamos'],
  ['11-01', 'Día de Todos los Santos'],
  ['12-08', 'Inmaculada Concepción'],
  ['12-09', 'Batalla de Ayacucho'],
  ['12-25', 'Navidad'],
]

export const feriadosDeRespaldo = (anio) =>
  Object.fromEntries(FERIADOS_FIJOS.map(([md, nombre]) => [`${anio}-${md}`, nombre]))

/** Mapa { 'YYYY-MM-DD': 'Nombre del feriado' } */
export async function obtenerFeriados(anio) {
  try {
    const lista = await fetchConCache(urlFeriados(anio), { ttl: 7 * 24 * UNA_HORA })
    return Object.fromEntries(lista.map((f) => [f.date, f.localName || f.name]))
  } catch {
    return feriadosDeRespaldo(anio)
  }
}
