import { ACCIONES, estadoInicial, reservasReducer } from './reservasReducer.js'

const reserva = { id: 'r1', estado: 'confirmada', hora: '20:00' }

describe('reservasReducer', () => {
  it('sincroniza los datos que llegan de la base de datos y termina la carga', () => {
    const e = reservasReducer(estadoInicial, { type: ACCIONES.SINCRONIZAR, datos: { reservas: [reserva], mesas: [{ id: 'm1' }] } })
    expect(e.reservas).toHaveLength(1)
    expect(e.cargando).toBe(false)
  })

  it('una sincronización parcial no borra el resto de datos', () => {
    const conMesas = reservasReducer(estadoInicial, { type: ACCIONES.SINCRONIZAR, datos: { mesas: [{ id: 'm1' }] } })
    const e = reservasReducer(conMesas, { type: ACCIONES.SINCRONIZAR, datos: { reservas: [reserva] } })
    expect(e.mesas).toHaveLength(1)
    expect(e.reservas).toHaveLength(1)
  })

  it('agrega una reserva nueva y reemplaza una existente', () => {
    const e1 = reservasReducer(estadoInicial, { type: ACCIONES.GUARDAR_RESERVA, reserva })
    const e2 = reservasReducer(e1, { type: ACCIONES.GUARDAR_RESERVA, reserva: { ...reserva, hora: '21:00' } })
    expect(e2.reservas).toHaveLength(1)
    expect(e2.reservas[0].hora).toBe('21:00')
  })

  it('cambia el estado sin modificar el estado anterior (inmutabilidad)', () => {
    const e1 = reservasReducer(estadoInicial, { type: ACCIONES.GUARDAR_RESERVA, reserva })
    const e2 = reservasReducer(e1, { type: ACCIONES.CAMBIAR_ESTADO, id: 'r1', estado: 'cancelada' })
    expect(e2.reservas[0].estado).toBe('cancelada')
    expect(e1.reservas[0].estado).toBe('confirmada')
  })

  it('actualiza la conexión, mesas y configuración', () => {
    let e = reservasReducer(estadoInicial, { type: ACCIONES.CONEXION, conexion: { estado: 'en-linea' } })
    e = reservasReducer(e, { type: ACCIONES.GUARDAR_MESA, mesa: { id: 'm9' } })
    e = reservasReducer(e, { type: ACCIONES.GUARDAR_CONFIG, config: { duracion: 60 } })
    expect(e.conexion.estado).toBe('en-linea')
    expect(e.conexion.modo).toBe('local')
    expect(e.mesas).toEqual([{ id: 'm9' }])
    expect(e.config.duracion).toBe(60)
  })

  it('lanza un error con acciones desconocidas', () => {
    expect(() => reservasReducer(estadoInicial, { type: 'otra' })).toThrow('Acción desconocida')
  })
})
