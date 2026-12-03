import {
  PERIODOS,
  aCSV,
  fechasDelPeriodo,
  reporteCancelaciones,
  reporteHorasPunta,
  reporteMesas,
  reporteOcupacion,
} from './reportes.js'
import { CONFIG_INICIAL } from './reservas.js'

const mesas = [
  { id: 'm1', nombre: 'Mesa 1', capacidad: 2, zona: 'Salón' },
  { id: 'm2', nombre: 'Mesa 2', capacidad: 4, zona: 'Terraza' },
]
const r = (id, fecha, hora, mesaId, personas, estado = 'completada', origen = 'web') => ({ id, fecha, hora, mesaId, personas, estado, origen })
const reservas = [
  r('1', '2026-11-28', '13:00', 'm1', 2),
  r('2', '2026-11-28', '20:00', 'm2', 4),
  r('3', '2026-11-28', '20:30', 'm1', 2, 'cancelada'),
  r('4', '2026-11-29', '20:00', 'm2', 3, 'no_asistio', 'admin'),
  r('5', '2026-11-30', '13:30', 'm1', 1, 'completada', 'admin'),
  r('6', '2026-10-01', '20:00', 'm1', 2), // fuera del periodo
]
const fechas = ['2026-11-28', '2026-11-29', '2026-11-30']

describe('fechasDelPeriodo', () => {
  it('genera los días del periodo en orden', () => {
    expect(fechasDelPeriodo('2026-12-01', PERIODOS.ultimos7)).toHaveLength(7)
    expect(fechasDelPeriodo('2026-12-01', PERIODOS.ultimos7)[0]).toBe('2026-11-24')
    expect(fechasDelPeriodo('2026-12-01', PERIODOS.proximos14)[0]).toBe('2026-12-01')
  })
})

describe('Reporte 1: ocupación', () => {
  it('calcula ocupación, reservas y comensales por día (sin canceladas)', () => {
    const { filas, pico } = reporteOcupacion(reservas, mesas, CONFIG_INICIAL, fechas)
    expect(filas).toHaveLength(3)
    expect(filas[0].reservas).toBe(2)
    expect(filas[0].comensales).toBe(6)
    expect(pico.fecha).toBe('2026-11-28')
  })
})

describe('Reporte 2: horas punta', () => {
  it('agrupa por hora y separa almuerzo y cena', () => {
    const { filas, punta, almuerzo, cena } = reporteHorasPunta(reservas, CONFIG_INICIAL, fechas)
    expect(filas.find((f) => f.hora === '20:00').reservas).toBe(2)
    expect(punta.reservas).toBe(2) // empate 13:00 y 20:00: se toma la primera
    expect(punta.hora).toBe('13:00')
    expect(almuerzo).toBe(2)
    expect(cena).toBe(2)
  })
})

describe('Reporte 3: cancelaciones y no-shows', () => {
  it('cuenta estados finales y calcula tasas', () => {
    const rep = reporteCancelaciones(reservas, fechas)
    expect(rep.total).toBe(5)
    expect(rep.canceladas).toBe(1)
    expect(rep.noAsistio).toBe(1)
    expect(rep.tasaCancelacion).toBe(20)
    expect(rep.comensalesPerdidos).toBe(5)
  })
})

describe('Reporte 4: mesas, zonas y canal', () => {
  it('suma reservas por mesa, zona y canal', () => {
    const rep = reporteMesas(reservas, mesas, fechas)
    expect(rep.filas.find((f) => f.mesaId === 'm1').reservas).toBe(2)
    expect(rep.zonas.find((z) => z.zona === 'Terraza').reservas).toBe(2)
    expect(rep.canales.web).toBe(2)
    expect(rep.canales.recepcion).toBe(2)
    expect(rep.canales.porcentajeWeb).toBe(50)
  })
})

describe('aCSV', () => {
  it('usa punto y coma y escapa comillas', () => {
    const csv = aCSV([{ a: 'Mesa "1"', b: 3 }], [{ campo: 'a', titulo: 'Mesa' }, { campo: 'b', titulo: 'Total' }])
    expect(csv).toBe('Mesa;Total\n"Mesa ""1""";3')
  })
})
