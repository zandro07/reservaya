import { describirClima, feriadosDeRespaldo, fetchConCache, obtenerFeriados, procesarClima } from './apis.js'

const respuestaClima = {
  daily: {
    time: ['2026-12-02', '2026-12-03'],
    weather_code: [1, 61],
    temperature_2m_max: [25.4, 21.1],
    temperature_2m_min: [19.2, 18.3],
    precipitation_probability_max: [5, 80],
  },
}

afterEach(() => {
  delete globalThis.fetch
})

describe('API de clima (Open-Meteo)', () => {
  it('convierte la respuesta en un pronóstico por día con zona sugerida', () => {
    const p = procesarClima(respuestaClima)
    expect(p['2026-12-02']).toMatchObject({ max: 25, min: 19, texto: 'Parcialmente nublado', zonaSugerida: 'Terraza' })
    expect(p['2026-12-03']).toMatchObject({ texto: 'Lluvia', zonaSugerida: 'Salón' })
  })
  it('describe los códigos WMO en español', () => {
    expect(describirClima(0).texto).toBe('Despejado')
    expect(describirClima(51).texto).toBe('Garúa')
  })
  it('devuelve un objeto vacío si la respuesta no tiene datos', () => {
    expect(procesarClima({})).toEqual({})
  })
})

describe('fetchConCache', () => {
  it('guarda la respuesta y no repite la petición', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ hola: 1 }) })
    await fetchConCache('https://ejemplo.test/a')
    const segunda = await fetchConCache('https://ejemplo.test/a')
    expect(segunda).toEqual({ hola: 1 })
    expect(globalThis.fetch).toHaveBeenCalledTimes(1)
  })
  it('lanza error si la API responde con un código HTTP de error', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500 })
    await expect(fetchConCache('https://ejemplo.test/b')).rejects.toThrow('HTTP 500')
  })
})

describe('API de feriados (Nager.Date)', () => {
  it('usa el nombre local del feriado', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => [{ date: '2026-07-28', localName: 'Fiestas Patrias', name: 'Independence Day' }] })
    expect(await obtenerFeriados(2026)).toEqual({ '2026-07-28': 'Fiestas Patrias' })
  })
  it('si la API falla, usa la lista de feriados fijos del Perú', async () => {
    globalThis.fetch = jest.fn().mockRejectedValue(new Error('sin internet'))
    const f = await obtenerFeriados(2030)
    expect(f['2030-12-25']).toBe('Navidad')
    expect(Object.keys(f)).toHaveLength(Object.keys(feriadosDeRespaldo(2030)).length)
  })
})
