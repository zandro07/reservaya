import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useAccionesReservas, useEstadoReservas } from './contextos.js'
import { MANANA, crearReserva, renderConProveedores } from '../pruebas/utilidades.jsx'

/** Componente mínimo para probar el estado global */
function Consumidor() {
  const { reservas, cargando, conexion } = useEstadoReservas()
  const { crear, cambiarEstado } = useAccionesReservas()
  if (cargando) return <p>Cargando</p>
  const nueva = (mesaId, telefono) => () => {
    const res = crear({ fecha: MANANA, hora: '20:00', mesaId, personas: 2, cliente: { nombre: 'Ana Torres', telefono }, origen: 'web' })
    document.getElementById('resultado').textContent = res.ok ? `ok ${res.reserva.codigo}` : Object.values(res.errores)[0]
  }
  return (
    <div>
      <p>Modo: {conexion.modo}</p>
      <ul>
        {reservas.map((r) => (
          <li key={r.id}>{r.cliente.nombre} · {r.estado}</li>
        ))}
      </ul>
      <button onClick={nueva('m1', '912345678')}>Reservar mesa libre</button>
      <button onClick={nueva('m2', '913345678')}>Reservar mesa ocupada</button>
      <button onClick={() => cambiarEstado('r1', 'cancelada')}>Cancelar r1</button>
      <output id="resultado" />
    </div>
  )
}

describe('<ReservasProvider /> (useReducer + Context)', () => {
  it('carga los datos de la fuente y guarda una reserva válida', async () => {
    const { fuente } = renderConProveedores(<Consumidor />)
    expect(await screen.findByText('Lucía Quispe · confirmada')).toBeInTheDocument()
    expect(screen.getByText('Modo: memoria')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Reservar mesa libre' }))
    expect(screen.getByText('Ana Torres · confirmada')).toBeInTheDocument()
    expect(document.getElementById('resultado')).toHaveTextContent(/^ok [A-Z0-9]{6}$/)
    expect(fuente.guardados).toHaveLength(1)
  })

  it('rechaza una reserva que choca con otra (sin guardar nada)', async () => {
    const { fuente } = renderConProveedores(<Consumidor />)
    await userEvent.click(await screen.findByRole('button', { name: 'Reservar mesa ocupada' }))
    expect(document.getElementById('resultado')).toHaveTextContent(/ya está reservada/)
    expect(fuente.guardados).toHaveLength(0)
  })

  it('cambia el estado de una reserva', async () => {
    renderConProveedores(<Consumidor />)
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar r1' }))
    expect(screen.getByText('Lucía Quispe · cancelada')).toBeInTheDocument()
  })

  it('se actualiza en tiempo real cuando otro dispositivo crea una reserva', async () => {
    const { fuente } = renderConProveedores(<Consumidor />)
    await screen.findByText('Lucía Quispe · confirmada')
    act(() => {
      fuente.simularCambioExterno({ reservas: [crearReserva(), crearReserva({ id: 'r9', cliente: { nombre: 'Kevin Torres', telefono: '955666777' } })] })
    })
    expect(screen.getByText('Kevin Torres · confirmada')).toBeInTheDocument()
  })
})
