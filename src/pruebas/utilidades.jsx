// Utilidades compartidas por las pruebas de componentes
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ReservasProvider } from '../context/ReservasProvider.jsx'
import { ToastProvider } from '../components/ui/ToastProvider.jsx'
import { crearFuenteMemoria } from '../servicios/fuenteMemoria.js'
import { CONFIG_INICIAL } from '../utils/reservas.js'
import { hoyISO, sumarDias } from '../utils/fechas.js'

export const MANANA = sumarDias(hoyISO(), 1)

export const MESAS = [
  { id: 'm1', nombre: 'Mesa 1', capacidad: 2, zona: 'Salón', activa: true },
  { id: 'm2', nombre: 'Mesa 2', capacidad: 4, zona: 'Salón', activa: true },
  { id: 'm3', nombre: 'Mesa 3', capacidad: 4, zona: 'Terraza', activa: true },
]

export function crearReserva(cambios = {}) {
  return {
    id: 'r1',
    codigo: 'ABC123',
    fecha: MANANA,
    hora: '20:00',
    mesaId: 'm2',
    personas: 4,
    cliente: { nombre: 'Lucía Quispe', telefono: '987654321', email: '' },
    notas: '',
    estado: 'confirmada',
    origen: 'web',
    ...cambios,
  }
}

export function datosPrueba(cambios = {}) {
  return { reservas: [crearReserva()], mesas: MESAS, config: { ...CONFIG_INICIAL }, ...cambios }
}

/** Renderiza un componente con router, estado global (datos en memoria) y notificaciones */
export function renderConProveedores(ui, { ruta = '/', datos = datosPrueba(), fuente } = {}) {
  const f = fuente ?? crearFuenteMemoria(datos)
  const resultado = render(
    <MemoryRouter initialEntries={[ruta]}>
      <ReservasProvider fuente={f}>
        <ToastProvider>{ui}</ToastProvider>
      </ReservasProvider>
    </MemoryRouter>,
  )
  return { ...resultado, fuente: f }
}
