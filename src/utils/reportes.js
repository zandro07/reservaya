// Cálculo de los 4 reportes del administrador (funciones puras, probadas con Jest):
//  1. Ocupación por día            → ¿qué días se llena el restaurante?
//  2. Horas punta                  → ¿a qué hora llegan más clientes? (personal y cocina)
//  3. Cancelaciones y no-shows     → ¿cuántas reservas se pierden?
//  4. Rendimiento de mesas y canal → ¿qué mesas/zonas se usan y por dónde reservan?
import { ocupacionDelDia } from './reservas.js'
import { DIAS_CORTOS, desdeISO, sumarDias } from './fechas.js'

export const PERIODOS = {
  ultimos7: { texto: 'Últimos 7 días', desde: -7, dias: 7 },
  ultimos30: { texto: 'Últimos 30 días', desde: -30, dias: 30 },
  proximos14: { texto: 'Próximos 14 días', desde: 0, dias: 14 },
}

/** Lista de fechas ISO del periodo, relativo a "hoy" */
export function fechasDelPeriodo(hoy, { desde, dias }) {
  return Array.from({ length: dias }, (_, i) => sumarDias(hoy, desde + i))
}

const enPeriodo = (reservas, fechas) => {
  const set = new Set(fechas)
  return reservas.filter((r) => set.has(r.fecha))
}
const noCancelada = (r) => r.estado !== 'cancelada'
const porcentaje = (parte, total) => (total ? Math.round((parte / total) * 1000) / 10 : 0)
const diaSemana = (iso) => DIAS_CORTOS[(desdeISO(iso).getDay() + 6) % 7]

/** Reporte 1: ocupación (%) por día */
export function reporteOcupacion(reservas, mesas, config, fechas) {
  const delPeriodo = enPeriodo(reservas, fechas)
  const filas = fechas.map((fecha) => {
    const delDia = delPeriodo.filter((r) => r.fecha === fecha)
    const activas = delDia.filter(noCancelada)
    return {
      fecha,
      etiqueta: `${diaSemana(fecha)} ${Number(fecha.slice(8))}`,
      ocupacion: ocupacionDelDia(delDia, mesas, fecha, config),
      reservas: activas.length,
      comensales: activas.reduce((s, r) => s + r.personas, 0),
    }
  })
  const promedio = filas.length ? Math.round(filas.reduce((s, f) => s + f.ocupacion, 0) / filas.length) : 0
  const pico = filas.reduce((max, f) => (f.ocupacion > (max?.ocupacion ?? -1) ? f : max), null)
  return { filas, promedio, pico }
}

/** Reporte 2: reservas y comensales por franja de una hora */
export function reporteHorasPunta(reservas, config, fechas) {
  const activas = enPeriodo(reservas, fechas).filter(noCancelada)
  const apertura = Number(config.apertura.slice(0, 2))
  const cierre = Number(config.cierre.slice(0, 2))
  const filas = []
  for (let h = apertura; h < cierre; h++) {
    const deLaHora = activas.filter((r) => Number(r.hora.slice(0, 2)) === h)
    filas.push({
      hora: `${String(h).padStart(2, '0')}:00`,
      etiqueta: `${h}h`,
      reservas: deLaHora.length,
      comensales: deLaHora.reduce((s, r) => s + r.personas, 0),
    })
  }
  const punta = filas.reduce((max, f) => (f.reservas > (max?.reservas ?? 0) ? f : max), null)
  const almuerzo = filas.filter((f) => f.hora < '17:00').reduce((s, f) => s + f.reservas, 0)
  const cena = filas.filter((f) => f.hora >= '17:00').reduce((s, f) => s + f.reservas, 0)
  return { filas, punta, almuerzo, cena }
}

/** Reporte 3: estado final de las reservas (cancelaciones y no-shows) */
export function reporteCancelaciones(reservas, fechas) {
  const lista = enPeriodo(reservas, fechas)
  const cuenta = (estado) => lista.filter((r) => r.estado === estado).length
  const total = lista.length
  const datos = {
    total,
    completadas: cuenta('completada') + cuenta('llego'),
    pendientes: cuenta('confirmada'),
    canceladas: cuenta('cancelada'),
    noAsistio: cuenta('no_asistio'),
  }
  // Comensales perdidos = personas de reservas canceladas o que no llegaron
  const perdidos = lista.filter((r) => ['cancelada', 'no_asistio'].includes(r.estado)).reduce((s, r) => s + r.personas, 0)
  return {
    ...datos,
    comensalesPerdidos: perdidos,
    tasaCancelacion: porcentaje(datos.canceladas, total),
    tasaNoShow: porcentaje(datos.noAsistio, total),
    segmentos: [
      { id: 'completadas', texto: 'Atendidas', valor: datos.completadas, tono: 'ok' },
      { id: 'pendientes', texto: 'Por atender', valor: datos.pendientes, tono: 'info' },
      { id: 'canceladas', texto: 'Canceladas', valor: datos.canceladas, tono: 'error' },
      { id: 'noAsistio', texto: 'No asistió', valor: datos.noAsistio, tono: 'aviso' },
    ],
  }
}

/** Reporte 4: uso de cada mesa, por zona y por canal de reserva */
export function reporteMesas(reservas, mesas, fechas) {
  const activas = enPeriodo(reservas, fechas).filter(noCancelada)
  const filas = mesas.map((m) => {
    const deMesa = activas.filter((r) => r.mesaId === m.id)
    const comensales = deMesa.reduce((s, r) => s + r.personas, 0)
    return {
      mesaId: m.id,
      etiqueta: m.nombre,
      zona: m.zona,
      capacidad: m.capacidad,
      reservas: deMesa.length,
      comensales,
      // Aprovechamiento: ¿se sientan tantas personas como sillas tiene la mesa?
      aprovechamiento: deMesa.length ? Math.round((comensales / (deMesa.length * m.capacidad)) * 100) : 0,
    }
  })
  const zonas = [...new Set(mesas.map((m) => m.zona))].map((zona) => ({
    zona,
    reservas: filas.filter((f) => f.zona === zona).reduce((s, f) => s + f.reservas, 0),
  }))
  const web = activas.filter((r) => r.origen === 'web').length
  return {
    filas,
    zonas,
    canales: { web, recepcion: activas.length - web, porcentajeWeb: porcentaje(web, activas.length) },
  }
}

/** Convierte filas en texto CSV (separador ; para que Excel en español lo abra bien) */
export function aCSV(filas, columnas) {
  const escapar = (v) => {
    const t = String(v ?? '')
    return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
  }
  const cabecera = columnas.map((c) => escapar(c.titulo)).join(';')
  const cuerpo = filas.map((f) => columnas.map((c) => escapar(f[c.campo])).join(';'))
  return [cabecera, ...cuerpo].join('\n')
}
