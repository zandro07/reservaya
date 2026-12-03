// Lógica de negocio pura (sin React): validación de conflictos y disponibilidad.
// Al estar separada de la interfaz se prueba con Jest (reservas.test.js).
import { aISO, aMinutos, generarHorarios, hoyISO } from './fechas.js'

export const CONFIG_INICIAL = {
  apertura: '12:00',
  cierre: '23:00',
  intervalo: 30, // minutos entre horarios ofrecidos
  duracion: 90, // minutos que se bloquea una mesa por reserva
  maxPersonas: 10,
}

export const ESTADOS = {
  confirmada: { etiqueta: 'Confirmada', tono: 'ok' },
  llego: { etiqueta: 'En mesa', tono: 'info' },
  completada: { etiqueta: 'Completada', tono: 'neutro' },
  no_asistio: { etiqueta: 'No asistió', tono: 'aviso' },
  cancelada: { etiqueta: 'Cancelada', tono: 'error' },
}

export const TOLERANCIA_MIN = 15

/** ¿Pasó la tolerancia sin que el cliente llegue? (habilita marcar "No asistió") */
export function vencioTolerancia(r, ahora = new Date()) {
  if (r.estado !== 'confirmada') return false
  const hoy = aISO(ahora)
  if (r.fecha !== hoy) return r.fecha < hoy
  return aMinutos(r.hora) + TOLERANCIA_MIN <= ahora.getHours() * 60 + ahora.getMinutes()
}

const activa = (r) => r.estado !== 'cancelada'

/** ¿Se superponen dos rangos [inicio, inicio + duracion)? */
export function seSuperponen(horaA, horaB, duracion) {
  const a = aMinutos(horaA)
  const b = aMinutos(horaB)
  return a < b + duracion && b < a + duracion
}

/** Reservas activas que chocan con una mesa/fecha/hora. */
export function conflictosDeMesa(reservas, { fecha, hora, mesaId, ignorarId }, duracion) {
  return reservas.filter(
    (r) =>
      activa(r) &&
      r.id !== ignorarId &&
      r.fecha === fecha &&
      r.mesaId === mesaId &&
      seSuperponen(r.hora, hora, duracion),
  )
}

const soloDigitos = (t = '') => t.replace(/\D/g, '')

/** Evita duplicaciones: el mismo cliente (teléfono) con reserva superpuesta ese día. */
export function reservaDuplicada(reservas, { fecha, hora, telefono, ignorarId }, duracion) {
  const tel = soloDigitos(telefono)
  if (!tel) return null
  return (
    reservas.find(
      (r) =>
        activa(r) &&
        r.id !== ignorarId &&
        r.fecha === fecha &&
        soloDigitos(r.cliente.telefono) === tel &&
        seSuperponen(r.hora, hora, duracion),
    ) || null
  )
}

/** Mesas libres para una fecha/hora y cantidad de personas (ordenadas por mejor ajuste). */
export function mesasDisponibles(reservas, mesas, { fecha, hora, personas, ignorarId }, duracion) {
  return mesas
    .filter((m) => m.activa !== false && m.capacidad >= personas)
    .filter((m) => conflictosDeMesa(reservas, { fecha, hora, mesaId: m.id, ignorarId }, duracion).length === 0)
    .sort((a, b) => a.capacidad - b.capacidad)
}

/** Disponibilidad de cada horario del día: cuántas mesas aptas quedan libres. */
export function disponibilidadDelDia(reservas, mesas, { fecha, personas, ahora = new Date() }, config) {
  const esHoy = fecha === hoyISO()
  const minutosAhora = ahora.getHours() * 60 + ahora.getMinutes()
  const aptas = mesas.filter((m) => m.activa !== false && m.capacidad >= personas).length
  return generarHorarios(config).map((hora) => {
    const pasado = esHoy && aMinutos(hora) <= minutosAhora
    const libres = pasado ? 0 : mesasDisponibles(reservas, mesas, { fecha, hora, personas }, config.duracion).length
    return { hora, libres, total: aptas, pasado }
  })
}

/** Porcentaje de ocupación de un día (mesa-horario ocupados / total). */
export function ocupacionDelDia(reservas, mesas, fecha, config) {
  const horarios = generarHorarios(config)
  const activas = mesas.filter((m) => m.activa !== false)
  const total = horarios.length * activas.length
  if (!total) return 0
  let ocupados = 0
  for (const hora of horarios) {
    for (const m of activas) {
      if (conflictosDeMesa(reservas, { fecha, hora, mesaId: m.id }, config.duracion).length) ocupados++
    }
  }
  return Math.round((ocupados / total) * 100)
}

/** Validación completa antes de guardar. Devuelve { ok, errores }. */
export function validarReserva(datos, reservas, mesas, config, ahora = new Date()) {
  const errores = {}
  const { fecha, hora, mesaId, personas, cliente = {} } = datos

  if (!fecha) errores.fecha = 'Selecciona una fecha.'
  else if (fecha < hoyISO()) errores.fecha = 'No puedes reservar en una fecha pasada.'

  if (!hora) errores.hora = 'Selecciona un horario.'
  else if (fecha === hoyISO() && aMinutos(hora) <= ahora.getHours() * 60 + ahora.getMinutes())
    errores.hora = 'Ese horario ya pasó.'

  if (!personas || personas < 1) errores.personas = 'Indica cuántas personas asistirán.'
  else if (personas > config.maxPersonas) errores.personas = `Máximo ${config.maxPersonas} personas por reserva.`

  if (!cliente.nombre || cliente.nombre.trim().length < 3) errores.nombre = 'Escribe tu nombre completo.'
  if (!/^9\d{8}$/.test(soloDigitos(cliente.telefono))) errores.telefono = 'Celular de 9 dígitos que empiece con 9.'
  if (cliente.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cliente.email)) errores.email = 'Correo no válido.'

  const mesa = mesas.find((m) => m.id === mesaId)
  if (!mesaId || !mesa) errores.mesaId = 'Selecciona una mesa.'
  else if (mesa.capacidad < personas) errores.mesaId = `${mesa.nombre} es para ${mesa.capacidad} personas.`

  if (!errores.fecha && !errores.hora && !errores.mesaId) {
    const choques = conflictosDeMesa(reservas, { fecha, hora, mesaId, ignorarId: datos.id }, config.duracion)
    if (choques.length) errores.mesaId = `${mesa.nombre} ya está reservada a las ${choques[0].hora}. Elige otra mesa u horario.`
    const dup = reservaDuplicada(reservas, { fecha, hora, telefono: cliente.telefono, ignorarId: datos.id }, config.duracion)
    if (dup) errores.general = `Ya existe una reserva con este celular a las ${dup.hora} (código ${dup.codigo}).`
  }

  return { ok: Object.keys(errores).length === 0, errores }
}

export function generarId() {
  const c = globalThis.crypto
  return c?.randomUUID ? c.randomUUID() : `r-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function generarCodigo() {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let c = ''
  for (let i = 0; i < 6; i++) c += letras[Math.floor(Math.random() * letras.length)]
  return c
}
