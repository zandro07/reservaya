// Datos de demostración del restaurante ficticio "Sabores del Rímac".
// Se cargan solo la primera vez (base de datos o localStorage vacíos).
// Incluyen un historial de 30 días para que los reportes tengan datos reales que mostrar.
import { aMinutos, desdeISO, hoyISO, sumarDias } from '../utils/fechas.js'
import { CONFIG_INICIAL, conflictosDeMesa } from '../utils/reservas.js'

export const RESTAURANTE = {
  nombre: 'Sabores del Rímac',
  lema: 'Cocina criolla y marina en el corazón de Lima',
  direccion: 'Jr. Ancash 245, Cercado de Lima',
  telefono: '(01) 426-7788',
}

export const MESAS_INICIALES = [
  { id: 'm1', nombre: 'Mesa 1', capacidad: 2, zona: 'Salón' },
  { id: 'm2', nombre: 'Mesa 2', capacidad: 2, zona: 'Salón' },
  { id: 'm3', nombre: 'Mesa 3', capacidad: 4, zona: 'Salón' },
  { id: 'm4', nombre: 'Mesa 4', capacidad: 4, zona: 'Salón' },
  { id: 'm5', nombre: 'Mesa 5', capacidad: 6, zona: 'Salón' },
  { id: 'm6', nombre: 'Mesa 6', capacidad: 2, zona: 'Terraza' },
  { id: 'm7', nombre: 'Mesa 7', capacidad: 4, zona: 'Terraza' },
  { id: 'm8', nombre: 'Mesa 8', capacidad: 8, zona: 'Terraza' },
]

const NOMBRES = [
  'Lucía Quispe', 'Diego Ramírez', 'Valeria Huamán', 'Jorge Mendoza', 'Camila Flores',
  'Renzo Salazar', 'Andrea Castillo', 'Martín Rojas', 'Fiorella Vargas', 'Álvaro Chávez',
  'Rosa Paredes', 'Kevin Torres', 'Daniela Cárdenas', 'Luis Gutiérrez',
]

// [díasDesdeHoy, hora, mesaId, personas]
const PLAN = [
  [0, '13:00', 'm3', 4], [0, '13:30', 'm1', 2], [0, '14:00', 'm5', 6], [0, '19:30', 'm8', 7],
  [0, '20:00', 'm3', 3], [0, '20:00', 'm4', 4], [0, '20:30', 'm7', 4], [0, '21:00', 'm2', 2],
  [1, '13:00', 'm4', 4], [1, '20:00', 'm5', 5], [1, '20:30', 'm6', 2],
  [2, '14:00', 'm3', 3], [2, '19:00', 'm8', 8], [2, '21:00', 'm1', 2],
  [3, '13:30', 'm7', 4], [4, '20:00', 'm3', 4], [4, '20:00', 'm5', 6], [4, '20:30', 'm8', 6],
  [5, '13:00', 'm1', 2], [5, '13:00', 'm2', 2], [5, '14:00', 'm4', 4], [5, '20:00', 'm7', 3],
  [6, '12:30', 'm5', 5], [8, '20:00', 'm3', 4], [10, '19:30', 'm8', 8], [12, '13:00', 'm6', 2],
  [-1, '20:00', 'm3', 4], [-2, '13:30', 'm5', 6],
]

// Generador pseudoaleatorio con semilla: los datos demo salen iguales cada vez
function aleatorio(semilla) {
  let s = semilla
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

const HORAS_FRECUENTES = ['12:30', '13:00', '13:00', '13:30', '13:30', '14:00', '14:30', '19:00', '19:30', '20:00', '20:00', '20:30', '20:30', '21:00', '21:30']
const GRUPOS = [2, 2, 2, 3, 4, 4, 4, 5, 6, 7]

/** Historial de los últimos 30 días con reservas atendidas, canceladas y no-shows */
function crearHistorial(hoy, existentes) {
  const azar = aleatorio(2026)
  const lista = []
  for (let d = -30; d <= -1; d++) {
    const fecha = sumarDias(hoy, d)
    const dia = desdeISO(fecha).getDay()
    const finDeSemana = dia === 0 || dia === 5 || dia === 6
    const cantidad = (finDeSemana ? 9 : 4) + Math.floor(azar() * 4)
    for (let k = 0; k < cantidad; k++) {
      const hora = HORAS_FRECUENTES[Math.floor(azar() * HORAS_FRECUENTES.length)]
      const personas = GRUPOS[Math.floor(azar() * GRUPOS.length)]
      const todas = [...existentes, ...lista]
      const mesa = MESAS_INICIALES.filter((m) => m.capacidad >= personas)
        .sort((a, b) => a.capacidad - b.capacidad)
        .find((m) => conflictosDeMesa(todas, { fecha, hora, mesaId: m.id }, CONFIG_INICIAL.duracion).length === 0)
      const x = azar()
      const web = azar() < 0.62
      if (!mesa) continue
      const i = lista.length
      lista.push({
        id: `hist-${i}`,
        codigo: `HR${String(1000 + i * 29).slice(-4)}`,
        fecha,
        hora,
        mesaId: mesa.id,
        personas,
        cliente: { nombre: NOMBRES[(i * 5) % NOMBRES.length], telefono: `9${String(70000000 + i * 7919).slice(0, 8)}`, email: '' },
        notas: '',
        estado: x < 0.12 ? 'cancelada' : x < 0.21 ? 'no_asistio' : 'completada',
        creadaEn: `${sumarDias(fecha, -2)}T15:00:00.000Z`,
        origen: web ? 'web' : 'admin',
      })
    }
  }
  return lista
}

/** Estado de una reserva de hoy según la hora actual (para que la demo sea realista) */
function estadoDeHoy(hora, ahora) {
  const transcurrido = ahora.getHours() * 60 + ahora.getMinutes() - aMinutos(hora)
  if (transcurrido >= CONFIG_INICIAL.duracion) return 'completada'
  if (transcurrido >= 0) return 'llego'
  return 'confirmada'
}

export function crearReservasDemo(ahora = new Date()) {
  const hoy = hoyISO()
  const actuales = PLAN.map(([dias, hora, mesaId, personas], i) => ({
    id: `demo-${i}`,
    codigo: `SR${String(1000 + i * 37).slice(-4)}`,
    fecha: sumarDias(hoy, dias),
    hora,
    mesaId,
    personas,
    cliente: {
      nombre: NOMBRES[i % NOMBRES.length],
      telefono: `9${String(87654321 + i * 1111).slice(0, 8)}`,
      email: '',
    },
    notas: i % 5 === 0 ? 'Cumpleaños, traer vela' : '',
    estado: dias < 0 ? 'completada' : dias === 0 ? estadoDeHoy(hora, ahora) : 'confirmada',
    creadaEn: new Date().toISOString(),
    origen: i % 3 === 0 ? 'admin' : 'web',
  }))
  return [...crearHistorial(hoy, actuales), ...actuales]
}

/** Datos completos para iniciar (o restablecer) la base de datos */
export function datosDemo() {
  return {
    reservas: crearReservasDemo(),
    mesas: MESAS_INICIALES.map((m) => ({ ...m, activa: true })),
    config: { ...CONFIG_INICIAL },
  }
}
