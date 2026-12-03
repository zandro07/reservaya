import {
  CONFIG_INICIAL,
  conflictosDeMesa,
  disponibilidadDelDia,
  generarCodigo,
  generarId,
  mesasDisponibles,
  ocupacionDelDia,
  reservaDuplicada,
  seSuperponen,
  validarReserva,
  vencioTolerancia,
} from './reservas.js'
import { aISO, generarHorarios, hoyISO, sumarDias } from './fechas.js'

const manana = sumarDias(hoyISO(), 1)
const mesas = [
  { id: 'a', nombre: 'Mesa A', capacidad: 2 },
  { id: 'b', nombre: 'Mesa B', capacidad: 4 },
]
const base = {
  id: 'r1',
  codigo: 'X1',
  fecha: manana,
  hora: '20:00',
  mesaId: 'b',
  personas: 4,
  estado: 'confirmada',
  cliente: { nombre: 'Ana Pérez', telefono: '987654321' },
}

describe('seSuperponen', () => {
  it('detecta choques dentro de la duración', () => {
    expect(seSuperponen('20:00', '21:00', 90)).toBe(true)
    expect(seSuperponen('20:00', '21:30', 90)).toBe(false)
  })
})

describe('conflictos y duplicados', () => {
  it('bloquea la misma mesa en horario superpuesto', () => {
    expect(conflictosDeMesa([base], { fecha: manana, hora: '20:30', mesaId: 'b' }, 90)).toHaveLength(1)
  })
  it('ignora reservas canceladas', () => {
    const cancelada = { ...base, estado: 'cancelada' }
    expect(conflictosDeMesa([cancelada], { fecha: manana, hora: '20:30', mesaId: 'b' }, 90)).toHaveLength(0)
  })
  it('detecta el mismo celular en otra mesa a la misma hora', () => {
    expect(reservaDuplicada([base], { fecha: manana, hora: '20:00', telefono: '987 654 321' }, 90)).not.toBeNull()
  })
  it('solo ofrece mesas libres con capacidad suficiente, de la más chica a la más grande', () => {
    const libres = mesasDisponibles([base], mesas, { fecha: manana, hora: '20:00', personas: 2 }, 90)
    expect(libres.map((m) => m.id)).toEqual(['a'])
  })
})

describe('validarReserva', () => {
  it('rechaza una reserva que choca', () => {
    const nueva = { ...base, id: 'r2', cliente: { nombre: 'Luis Soto', telefono: '912345678' } }
    const { ok, errores } = validarReserva(nueva, [base], mesas, CONFIG_INICIAL)
    expect(ok).toBe(false)
    expect(errores.mesaId).toMatch(/ya está reservada/)
  })
  it('acepta una reserva válida', () => {
    const nueva = { ...base, id: 'r2', mesaId: 'a', personas: 2, cliente: { nombre: 'Luis Soto', telefono: '912345678' } }
    expect(validarReserva(nueva, [base], mesas, CONFIG_INICIAL).ok).toBe(true)
  })
  it('valida celular peruano y fecha no pasada', () => {
    const mala = { ...base, id: 'r3', fecha: sumarDias(hoyISO(), -1), cliente: { nombre: 'Al', telefono: '12345' } }
    const { errores } = validarReserva(mala, [], mesas, CONFIG_INICIAL)
    expect(errores.fecha).toBeDefined()
    expect(errores.telefono).toBeDefined()
    expect(errores.nombre).toBeDefined()
  })
  it('no permite más personas que el máximo configurado', () => {
    const { errores } = validarReserva({ ...base, personas: 20 }, [], mesas, CONFIG_INICIAL)
    expect(errores.personas).toMatch(/Máximo/)
  })
})

describe('disponibilidad y ocupación', () => {
  it('marca horarios pasados de hoy como no disponibles', () => {
    const tarde = new Date()
    tarde.setHours(23, 0, 0, 0)
    const dia = disponibilidadDelDia([], mesas, { fecha: hoyISO(), personas: 2, ahora: tarde }, CONFIG_INICIAL)
    expect(dia.every((h) => h.pasado && h.libres === 0)).toBe(true)
  })
  it('calcula el porcentaje de ocupación de un día', () => {
    expect(ocupacionDelDia([], mesas, manana, CONFIG_INICIAL)).toBe(0)
    expect(ocupacionDelDia([base], mesas, manana, CONFIG_INICIAL)).toBeGreaterThan(0)
  })
})

describe('vencioTolerancia (no-show)', () => {
  const ahora = new Date(2026, 11, 1, 20, 30)
  const hoy = aISO(ahora)
  it('habilita "No asistió" después de 15 minutos', () => {
    expect(vencioTolerancia({ ...base, fecha: hoy, hora: '20:00' }, ahora)).toBe(true)
    expect(vencioTolerancia({ ...base, fecha: hoy, hora: '20:20' }, ahora)).toBe(false)
  })
  it('solo aplica a reservas confirmadas', () => {
    expect(vencioTolerancia({ ...base, fecha: hoy, hora: '19:00', estado: 'llego' }, ahora)).toBe(false)
  })
  it('las reservas de días anteriores sin cerrar están vencidas', () => {
    expect(vencioTolerancia({ ...base, fecha: '2026-11-20' }, ahora)).toBe(true)
  })
})

describe('generadores', () => {
  it('la última reserva termina antes del cierre', () => {
    const h = generarHorarios(CONFIG_INICIAL)
    expect(h[0]).toBe('12:00')
    expect(h.at(-1)).toBe('21:30')
  })
  it('crea códigos de 6 caracteres sin letras confusas e ids únicos', () => {
    expect(generarCodigo()).toMatch(/^[A-HJ-NP-Z2-9]{6}$/)
    expect(generarId()).not.toBe(generarId())
  })
})
