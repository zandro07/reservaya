import { useState } from 'react'
import { useAccionesReservas, useEstadoReservas, useToast } from '../../context/contextos.js'
import { Boton } from '../ui/Boton.jsx'
import { Modal } from '../ui/Modal.jsx'
import { EstadoSistema } from './EstadoSistema.jsx'

/** Pestaña "Mesas y ajustes": mesas, reglas de reserva y monitoreo del sistema */
export function PanelAjustes() {
  const { mesas, config } = useEstadoReservas()
  const { setConfig, agregarMesa, alternarMesa, restablecerDemo } = useAccionesReservas()
  const toast = useToast()
  const [nueva, setNueva] = useState({ capacidad: 4, zona: 'Salón' })
  const [confirmarReinicio, setConfirmarReinicio] = useState(false)

  return (
    <div className="panel-mesas">
      <div className="tarjeta">
        <h2 className="subtitulo">Mesas ({mesas.filter((m) => m.activa !== false).length} activas)</h2>
        <ul className="mesas-admin">
          {mesas.map((m) => (
            <li key={m.id} className={m.activa === false ? 'inactiva' : ''}>
              <span><strong>{m.nombre}</strong> · {m.zona} · {m.capacidad} personas</span>
              <label className="interruptor">
                <input type="checkbox" checked={m.activa !== false} onChange={() => alternarMesa(m.id)} aria-label={`Activar ${m.nombre}`} />
                <span />
              </label>
            </li>
          ))}
        </ul>
        <form
          className="mesas-admin__nueva"
          onSubmit={(e) => {
            e.preventDefault()
            agregarMesa(nueva)
            toast('Mesa agregada')
          }}
        >
          <select value={nueva.capacidad} onChange={(e) => setNueva({ ...nueva, capacidad: e.target.value })} aria-label="Capacidad">
            {[2, 4, 6, 8, 10].map((n) => <option key={n} value={n}>{n} personas</option>)}
          </select>
          <select value={nueva.zona} onChange={(e) => setNueva({ ...nueva, zona: e.target.value })} aria-label="Zona">
            <option>Salón</option>
            <option>Terraza</option>
          </select>
          <Boton tam="sm" icono="mas" type="submit">Agregar</Boton>
        </form>
      </div>

      <div className="tarjeta">
        <h2 className="subtitulo">Reglas de reserva</h2>
        <div className="rejilla-campos">
          <label className="campo">
            <span>Duración por reserva</span>
            <select value={config.duracion} onChange={(e) => setConfig({ ...config, duracion: Number(e.target.value) })}>
              {[60, 90, 120].map((n) => <option key={n} value={n}>{n} minutos</option>)}
            </select>
          </label>
          <label className="campo">
            <span>Intervalo entre horarios</span>
            <select value={config.intervalo} onChange={(e) => setConfig({ ...config, intervalo: Number(e.target.value) })}>
              {[15, 30].map((n) => <option key={n} value={n}>{n} minutos</option>)}
            </select>
          </label>
        </div>
        <p className="campo__ayuda">Atención: {config.apertura} – {config.cierre}. La duración define cuánto tiempo queda bloqueada una mesa y evita choques de horario.</p>
        <Boton variante="fantasma" tam="sm" onClick={() => setConfirmarReinicio(true)}>Restablecer datos demo</Boton>
      </div>

      <EstadoSistema />

      <Modal abierto={confirmarReinicio} onCerrar={() => setConfirmarReinicio(false)} titulo="¿Restablecer los datos?" ancho={420}>
        <p>Se borrarán todas las reservas y mesas actuales y se cargarán los datos de demostración (incluye 30 días de historial). Todos los dispositivos conectados verán el cambio.</p>
        <div className="formulario__acciones">
          <Boton variante="fantasma" onClick={() => setConfirmarReinicio(false)}>Mantener</Boton>
          <Boton
            variante="peligro"
            onClick={() => {
              restablecerDemo()
              setConfirmarReinicio(false)
              toast('Datos de demostración restablecidos')
            }}
          >
            Sí, restablecer
          </Boton>
        </div>
      </Modal>
    </div>
  )
}
