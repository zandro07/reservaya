import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Reservar from './Reservar.jsx'
import MisReservas from './MisReservas.jsx'
import Reportes from './admin/Reportes.jsx'
import { MANANA, renderConProveedores } from '../pruebas/utilidades.jsx'

describe('Página Reservar (flujo completo del cliente)', () => {
  it('reserva en 4 pasos y muestra el código de confirmación', async () => {
    const usuario = userEvent.setup()
    const { fuente } = renderConProveedores(<Reservar />, { ruta: `/reservar?fecha=${MANANA}` })

    // Paso 1: fecha y personas
    expect(await screen.findByRole('heading', { name: '¿Cuándo nos visitas?' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }))

    // Paso 2: horario y mesa (la mesa se sugiere sola)
    expect(await screen.findByRole('heading', { name: 'Elige horario y mesa' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: /13:00/ }))
    expect(await screen.findByText('Mesas a las 13:00')).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }))

    // Paso 3: datos con validación en línea
    expect(await screen.findByRole('heading', { name: '¿A nombre de quién?' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(await screen.findByText(/9 dígitos/)).toBeInTheDocument()
    await usuario.type(screen.getByLabelText(/Nombre/), 'Ana Torres')
    await usuario.type(screen.getByLabelText(/Celular/), '912345678')
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }))

    // Paso 4: confirmar
    expect(await screen.findByRole('heading', { name: 'Revisa y confirma' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Confirmar reserva' }))

    expect(await screen.findByRole('heading', { name: /Te esperamos, Ana/ })).toBeInTheDocument()
    expect(fuente.guardados[0].valor).toMatchObject({ hora: '13:00', personas: 2, origen: 'web' })
  })
})

describe('Página Mis reservas', () => {
  it('busca por celular y permite cancelar con confirmación', async () => {
    const usuario = userEvent.setup()
    renderConProveedores(<MisReservas />, { ruta: '/mis-reservas' })
    await usuario.type(await screen.findByLabelText('Celular'), '987654321')
    await usuario.click(screen.getByRole('button', { name: /Buscar/ }))
    expect(await screen.findByText('Lucía Quispe')).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: /Cancelar/ }))
    const dialogo = await screen.findByRole('dialog', { name: '¿Cancelar reserva?' })
    await usuario.click(within(dialogo).getByRole('button', { name: /Sí, cancelar/ }))
    expect(await screen.findByText(/cancelada\. La mesa quedó libre/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeInTheDocument()
  })
})

describe('Reportes del administrador', () => {
  it('muestra los 4 reportes', async () => {
    renderConProveedores(<Reportes />)
    for (const titulo of ['Ocupación por día', 'Horas punta', 'Cancelaciones y no-shows', 'Mesas, zonas y canal']) {
      expect(await screen.findByRole('heading', { name: new RegExp(titulo) })).toBeInTheDocument()
    }
    await userEvent.click(screen.getByRole('tab', { name: 'Próximos 14 días' }))
    expect(screen.getByRole('tab', { name: 'Próximos 14 días' })).toHaveAttribute('aria-selected', 'true')
  })
})
