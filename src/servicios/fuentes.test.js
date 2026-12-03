import { CLAVES, crearFuenteLocal } from './fuenteLocal.js'
import { crearFuenteMemoria } from './fuenteMemoria.js'
import { obtenerFuente } from './fuenteDatos.js'
import { calificar, obtenerResumen, registrarEvento, registrarMetrica } from './monitoreo.js'

describe('fuente local (localStorage)', () => {
  it('carga los datos de demostración la primera vez', () => {
    const fuente = crearFuenteLocal()
    const recibido = jest.fn()
    const cancelar = fuente.suscribir(recibido)
    const datos = recibido.mock.calls[0][0]
    expect(datos.mesas.length).toBeGreaterThan(0)
    expect(datos.reservas.length).toBeGreaterThan(20) // incluye el historial de 30 días
    cancelar()
  })

  it('guarda y actualiza reservas en localStorage', async () => {
    const fuente = crearFuenteLocal()
    fuente.suscribir(() => {})
    await fuente.guardarReserva({ id: 'nueva', estado: 'confirmada' })
    await fuente.guardarReserva({ id: 'nueva', estado: 'cancelada' })
    const guardadas = JSON.parse(localStorage.getItem(CLAVES.reservas)).filter((r) => r.id === 'nueva')
    expect(guardadas).toEqual([{ id: 'nueva', estado: 'cancelada' }])
  })
})

describe('fuente en memoria (pruebas)', () => {
  it('avisa a los suscriptores cuando otro dispositivo cambia los datos', () => {
    const fuente = crearFuenteMemoria({ reservas: [] })
    const recibido = jest.fn()
    fuente.suscribir(recibido)
    fuente.simularCambioExterno({ reservas: [{ id: 'x' }] })
    expect(recibido).toHaveBeenLastCalledWith({ reservas: [{ id: 'x' }] })
  })
})

describe('selección de fuente', () => {
  it('sin claves de Firebase usa la fuente local', async () => {
    const fuente = await obtenerFuente()
    expect(fuente.nombre).toBe('local')
  })
})

describe('monitoreo', () => {
  it('registra errores y métricas', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    registrarEvento('error', { origen: 'prueba', mensaje: 'falló algo' })
    registrarMetrica('LCP', 1800.4)
    const resumen = obtenerResumen()
    expect(resumen.errores[0].mensaje).toBe('falló algo')
    expect(resumen.metricas.LCP).toBe(1800)
  })
  it('califica las métricas con los umbrales de Web Vitals', () => {
    expect(calificar('LCP', 2000)).toBe('bueno')
    expect(calificar('CLS', 0.2)).toBe('mejorar')
    expect(calificar('INP', 900)).toBe('malo')
    expect(calificar('INP', undefined)).toBe('sin-dato')
  })
})
