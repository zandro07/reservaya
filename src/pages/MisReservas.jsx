import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAccionesReservas, useEstadoReservas, useToast } from '../context/contextos.js'
import { ListaReservas } from '../components/ListaReservas.jsx'
import { Modal } from '../components/ui/Modal.jsx'
import { Boton } from '../components/ui/Boton.jsx'
import { Campo, Vacio } from '../components/ui/Basicos.jsx'
import { formatoLargo, hoyISO } from '../utils/fechas.js'

const digitos = (t = '') => t.replace(/\D/g, '')

export default function MisReservas() {
  const { reservas, mesas } = useEstadoReservas()
  const { cambiarEstado, actualizar } = useAccionesReservas()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [telefono, setTelefono] = useState(params.get('tel') || '')
  const [buscado, setBuscado] = useState(params.get('tel') || '')
  const [error, setError] = useState('')
  const [aCancelar, setACancelar] = useState(null)

  // useEffect: sincronizar la búsqueda con la URL (permite compartir/recargar)
  useEffect(() => {
    if (buscado) setParams({ tel: buscado }, { replace: true })
  }, [buscado, setParams])

  const mias = useMemo(
    () => (buscado ? reservas.filter((r) => digitos(r.cliente.telefono) === digitos(buscado) && r.fecha >= hoyISO()) : []),
    [reservas, buscado],
  )

  const buscar = (e) => {
    e.preventDefault()
    if (digitos(telefono).length !== 9) {
      setError('Ingresa tu celular de 9 dígitos.')
      return
    }
    setError('')
    setBuscado(telefono)
  }

  const confirmarCancelacion = () => {
    const r = aCancelar
    cambiarEstado(r.id, 'cancelada')
    toast(`Reserva ${r.codigo} cancelada. La mesa quedó libre.`, 'ok', {
      accion: {
        texto: 'Deshacer',
        alHacer: () => {
          const res = actualizar(r.id, { estado: 'confirmada' })
          toast(res.ok ? `Reserva ${r.codigo} recuperada` : 'La mesa ya fue tomada por otra persona.', res.ok ? 'ok' : 'error')
        },
      },
    })
    setACancelar(null)
  }

  return (
    <section className="contenedor seccion estrecho">
      <h1>Mis reservas</h1>
      <p className="texto-suave">Consulta, revisa o cancela tus próximas reservas con el celular que registraste.</p>

      <form className="tarjeta buscar-reserva" onSubmit={buscar} noValidate>
        <Campo id="mr-tel" etiqueta="Celular" error={error}>
          <input id="mr-tel" type="tel" inputMode="numeric" placeholder="987 654 321" value={telefono} onChange={(e) => setTelefono(e.target.value)} aria-invalid={!!error} />
        </Campo>
        <Boton type="submit" icono="buscar">Buscar</Boton>
      </form>

      {buscado && (
        <ListaReservas
          reservas={mias}
          mesas={mesas}
          modo="cliente"
          onCambiarEstado={(r) => setACancelar(r)}
          vacio={
            <Vacio titulo="No encontramos reservas próximas">
              ¿Aún no reservas? <Link to="/reservar">Haz tu reserva aquí</Link>
            </Vacio>
          }
        />
      )}

      <Modal abierto={!!aCancelar} onCerrar={() => setACancelar(null)} titulo="¿Cancelar reserva?" ancho={420}>
        {aCancelar && (
          <>
            <p>
              Vas a cancelar tu reserva del <strong>{formatoLargo(aCancelar.fecha)}</strong> a las <strong>{aCancelar.hora}</strong>. Tendrás unos segundos para deshacerlo.
            </p>
            <div className="formulario__acciones">
              <Boton variante="fantasma" onClick={() => setACancelar(null)}>Mantener</Boton>
              <Boton variante="peligro" icono="x" onClick={confirmarCancelacion}>Sí, cancelar</Boton>
            </div>
          </>
        )}
      </Modal>
    </section>
  )
}
