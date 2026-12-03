// Fuente de datos en memoria. Se usa en las pruebas automatizadas (Jest)
// para tener datos controlados y simular cambios hechos desde "otro dispositivo".
const copiar = (v) => JSON.parse(JSON.stringify(v))

export function crearFuenteMemoria({ reservas = [], mesas = [], config = null } = {}) {
  let datos = copiar({ reservas, mesas, config })
  const oyentes = new Set()
  const guardados = []

  const emitir = (parcial) => oyentes.forEach((o) => o(copiar(parcial)))
  const upsert = (lista, item) => [...lista.filter((x) => x.id !== item.id), item]

  return {
    nombre: 'memoria',
    guardados, // historial de escrituras, útil para verificar en las pruebas

    suscribir(alCambiar, alEstado = () => {}) {
      oyentes.add(alCambiar)
      alCambiar(copiar(datos))
      alEstado({ estado: 'local', ultimaSync: Date.now() })
      return () => oyentes.delete(alCambiar)
    },
    async guardarReserva(r) {
      datos.reservas = upsert(datos.reservas, r)
      guardados.push({ tipo: 'reserva', valor: r })
    },
    async guardarMesa(m) {
      datos.mesas = upsert(datos.mesas, m)
      guardados.push({ tipo: 'mesa', valor: m })
    },
    async guardarConfig(c) {
      datos.config = c
      guardados.push({ tipo: 'config', valor: c })
    },
    async restablecer(nuevos) {
      datos = copiar(nuevos)
      emitir(datos)
    },

    /** Simula que otra persona (otro dispositivo) cambió los datos */
    simularCambioExterno(parcial) {
      datos = { ...datos, ...copiar(parcial) }
      emitir(parcial)
    },
  }
}
