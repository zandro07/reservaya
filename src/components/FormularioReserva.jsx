import { useEffect, useMemo, useState } from 'react'
import { useEstadoReservas } from '../context/contextos.js'
import { disponibilidadDelDia, mesasDisponibles } from '../utils/reservas.js'
import { hoyISO } from '../utils/fechas.js'
import { Campo, Contador } from './ui/Basicos.jsx'
import { Boton } from './ui/Boton.jsx'
import { CamposCliente } from './CamposCliente.jsx'

const VACIO = { nombre: '', telefono: '', email: '' }

/**
 * Formulario de reserva compacto para el administrador (reservas por teléfono o presenciales).
 * Solo lista horarios y mesas libres, recalculados con useMemo cada vez que cambian fecha/personas.
 */
export function FormularioReserva({ inicial, fechaInicial, onGuardar, onCancelar }) {
  const { reservas, mesas, config } = useEstadoReservas()
  const [fecha, setFecha] = useState(inicial?.fecha ?? fechaInicial ?? hoyISO())
  const [personas, setPersonas] = useState(inicial?.personas ?? 2)
  const [hora, setHora] = useState(inicial?.hora ?? '')
  const [mesaId, setMesaId] = useState(inicial?.mesaId ?? '')
  const [cliente, setCliente] = useState(inicial?.cliente ?? VACIO)
  const [notas, setNotas] = useState(inicial?.notas ?? '')
  const [errores, setErrores] = useState({})

  const horarios = useMemo(
    () => disponibilidadDelDia(reservas.filter((r) => r.id !== inicial?.id), mesas, { fecha, personas }, config),
    [reservas, mesas, fecha, personas, config, inicial?.id],
  )
  const libres = useMemo(
    () => (hora ? mesasDisponibles(reservas, mesas, { fecha, hora, personas, ignorarId: inicial?.id }, config.duracion) : []),
    [reservas, mesas, fecha, hora, personas, config.duracion, inicial?.id],
  )

  // useEffect: si la mesa elegida deja de estar libre (cambió hora/personas), limpiar y sugerir la mejor
  useEffect(() => {
    if (!hora) return
    if (!libres.some((m) => m.id === mesaId)) setMesaId(libres[0]?.id ?? '')
  }, [libres, hora, mesaId])

  const enviar = (e) => {
    e.preventDefault()
    const res = onGuardar({ fecha, hora, mesaId, personas, cliente, notas, origen: inicial?.origen ?? 'admin' })
    if (res && !res.ok) setErrores(res.errores)
  }

  return (
    <form onSubmit={enviar} noValidate className="formulario">
      {errores.general && <p className="aviso aviso--error" role="alert">{errores.general}</p>}
      <div className="rejilla-campos">
        <Campo id="f-fecha" etiqueta="Fecha" error={errores.fecha}>
          <input id="f-fecha" type="date" min={hoyISO()} value={fecha} onChange={(e) => { setFecha(e.target.value); setHora('') }} />
        </Campo>
        <Campo id="f-personas" etiqueta="Personas" error={errores.personas}>
          <Contador valor={personas} onCambiar={setPersonas} max={config.maxPersonas} etiqueta="Número de personas" />
        </Campo>
        <Campo id="f-hora" etiqueta="Horario" error={errores.hora}>
          <select id="f-hora" value={hora} onChange={(e) => setHora(e.target.value)}>
            <option value="">Seleccionar…</option>
            {horarios.map((h) => (
              <option key={h.hora} value={h.hora} disabled={h.libres === 0}>
                {h.hora} {h.libres === 0 ? '— lleno' : `— ${h.libres} libres`}
              </option>
            ))}
          </select>
        </Campo>
        <Campo id="f-mesa" etiqueta="Mesa" error={errores.mesaId} ayuda={hora && !libres.length ? 'No hay mesas libres' : undefined}>
          <select id="f-mesa" value={mesaId} onChange={(e) => setMesaId(e.target.value)} disabled={!hora}>
            <option value="">{hora ? 'Seleccionar…' : 'Primero elige horario'}</option>
            {libres.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre} · {m.zona} · {m.capacidad} personas
              </option>
            ))}
          </select>
        </Campo>
      </div>
      <CamposCliente
        prefijo="f"
        cliente={cliente}
        notas={notas}
        errores={errores}
        onCambiar={(c, n) => {
          setCliente(c)
          if (n !== undefined) setNotas(n)
        }}
      />
      <div className="formulario__acciones">
        <Boton type="button" variante="fantasma" onClick={onCancelar}>Cancelar</Boton>
        <Boton type="submit" icono="check">{inicial?.id ? 'Guardar cambios' : 'Registrar reserva'}</Boton>
      </div>
    </form>
  )
}
