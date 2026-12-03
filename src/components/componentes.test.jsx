import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SelectorHorario } from './SelectorHorario.jsx'
import { MapaMesas } from './MapaMesas.jsx'
import { ListaReservas } from './ListaReservas.jsx'
import { ErrorBoundary } from './ErrorBoundary.jsx'
import { GraficoBarras, GraficoDona } from './graficos/Graficos.jsx'
import { MESAS, crearReserva } from '../pruebas/utilidades.jsx'
import { sumarDias, hoyISO } from '../utils/fechas.js'

describe('<SelectorHorario />', () => {
  const disponibilidad = [
    { hora: '13:00', libres: 4, total: 4, pasado: false },
    { hora: '13:30', libres: 0, total: 4, pasado: false },
    { hora: '20:00', libres: 1, total: 4, pasado: false },
  ]

  it('muestra el estado de cada horario y bloquea los llenos', () => {
    render(<SelectorHorario disponibilidad={disponibilidad} valor="" onSeleccionar={() => {}} />)
    expect(screen.getByRole('button', { name: /13:30/ })).toBeDisabled()
    expect(screen.getByRole('button', { name: /13:30/ })).toHaveTextContent('Lleno')
    expect(screen.getByRole('button', { name: /20:00/ })).toHaveTextContent('Quedan 1')
    expect(screen.getByRole('group', { name: 'Almuerzo' })).toBeInTheDocument()
  })

  it('avisa qué horario eligió el usuario', async () => {
    const onSeleccionar = jest.fn()
    render(<SelectorHorario disponibilidad={disponibilidad} valor="13:00" onSeleccionar={onSeleccionar} />)
    expect(screen.getByRole('button', { name: /13:00/ })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: /20:00/ }))
    expect(onSeleccionar).toHaveBeenCalledWith('20:00')
  })
})

describe('<MapaMesas />', () => {
  it('distingue mesas libres, ocupadas y pequeñas, y marca la zona sugerida por el clima', async () => {
    const onSeleccionar = jest.fn()
    render(<MapaMesas mesas={MESAS} disponiblesIds={['m3']} personas={3} valor="" onSeleccionar={onSeleccionar} zonaSugerida="Terraza" />)
    expect(screen.getByRole('button', { name: /Mesa 1.*capacidad insuficiente/ })).toBeDisabled()
    expect(screen.getByRole('button', { name: /Mesa 2.*ocupada/ })).toBeDisabled()
    expect(screen.getByText('Recomendada por el clima')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Mesa 3.*disponible/ }))
    expect(onSeleccionar).toHaveBeenCalledWith('m3')
  })
})

describe('<ListaReservas />', () => {
  const reservas = [
    crearReserva(),
    crearReserva({ id: 'r2', codigo: 'ZZZ999', cliente: { nombre: 'Jorge Mendoza', telefono: '911222333' } }),
    crearReserva({ id: 'r3', fecha: sumarDias(hoyISO(), -1), cliente: { nombre: 'Rosa Paredes', telefono: '944555666' } }),
  ]

  it('filtra por texto (nombre, celular o código)', async () => {
    render(<ListaReservas reservas={reservas} mesas={MESAS} modo="admin" onEditar={() => {}} onCambiarEstado={() => {}} />)
    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar reservas' }), 'zzz')
    expect(await screen.findByText('Jorge Mendoza')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('Lucía Quispe')).not.toBeInTheDocument())
  })

  it('ofrece "No asistió" solo cuando venció la tolerancia', async () => {
    const onCambiarEstado = jest.fn()
    render(<ListaReservas reservas={reservas} mesas={MESAS} modo="admin" onEditar={() => {}} onCambiarEstado={onCambiarEstado} />)
    const filaRosa = screen.getByText('Rosa Paredes').closest('li')
    await userEvent.click(within(filaRosa).getByRole('button', { name: /No asistió/ }))
    expect(onCambiarEstado).toHaveBeenCalledWith(expect.objectContaining({ id: 'r3' }), 'no_asistio')
    const filaLucia = screen.getByText('Lucía Quispe').closest('li')
    expect(within(filaLucia).queryByRole('button', { name: /No asistió/ })).not.toBeInTheDocument()
  })

  it('el cliente solo puede cancelar', () => {
    render(<ListaReservas reservas={[reservas[0]]} mesas={MESAS} modo="cliente" onCambiarEstado={() => {}} />)
    expect(screen.getByRole('button', { name: /Cancelar reserva/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Llegó/ })).not.toBeInTheDocument()
  })
})

describe('Gráficos', () => {
  it('son accesibles: incluyen una tabla para lectores de pantalla', () => {
    render(<GraficoBarras descripcion="Reservas por hora" datos={[{ etiqueta: '13h', valor: 5 }, { etiqueta: '20h', valor: 9 }]} />)
    expect(screen.getByRole('table', { name: 'Reservas por hora' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: '9' })).toBeInTheDocument()
  })
  it('la dona muestra porcentajes de cada estado', () => {
    render(<GraficoDona descripcion="Estados" centro={4} subcentro="reservas" segmentos={[{ id: 'a', texto: 'Atendidas', valor: 3, tono: 'ok' }, { id: 'b', texto: 'Canceladas', valor: 1, tono: 'error' }]} />)
    expect(screen.getByText('75%')).toBeInTheDocument()
    expect(screen.getByText('25%')).toBeInTheDocument()
  })
})

describe('<ErrorBoundary />', () => {
  it('muestra un mensaje en vez de dejar la pantalla en blanco', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    const Roto = () => {
      throw new Error('fallo de prueba')
    }
    render(
      <ErrorBoundary>
        <Roto />
      </ErrorBoundary>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Algo salió mal')
    expect(screen.getByText('fallo de prueba')).toBeInTheDocument()
  })
})
