import { useEffect, useState } from 'react'
import { useEstadoReservas } from '../../context/contextos.js'
import { UMBRALES, calificar, limpiarMonitoreo, obtenerResumen, suscribirMonitoreo } from '../../servicios/monitoreo.js'
import { MODO, VERSION } from '../../servicios/entorno.js'
import { Boton } from '../ui/Boton.jsx'
import { Icono } from '../ui/Icono.jsx'

const TEXTO_CONEXION = {
  'en-linea': 'En línea',
  'sin-conexion': 'Sin conexión (se sincroniza al volver)',
  local: 'Modo local (este navegador)',
  conectando: 'Conectando…',
  error: 'Error de conexión',
}

/** Indicador compacto del estado de la conexión en tiempo real */
export function EstadoConexion() {
  const { conexion } = useEstadoReservas()
  const nube = conexion.modo === 'firebase'
  return (
    <p className={`conexion conexion--${conexion.estado}`} role="status">
      <span className="pulso" aria-hidden="true" />
      {nube ? 'Firebase · ' : ''}
      {TEXTO_CONEXION[conexion.estado] ?? conexion.estado}
      {conexion.pendientes && ' · guardando…'}
    </p>
  )
}

const hora = (ms) => (ms ? new Date(ms).toLocaleTimeString('es-PE') : '—')

/**
 * Monitoreo continuo visible para el administrador:
 * conexión con la base de datos, Web Vitals y errores registrados.
 */
export function EstadoSistema() {
  const { conexion, reservas } = useEstadoReservas()
  const [resumen, setResumen] = useState(obtenerResumen)

  // useEffect: se suscribe al monitoreo y se actualiza solo cuando hay métricas o errores nuevos
  useEffect(() => suscribirMonitoreo(setResumen), [])

  const sync = resumen.eventos.find((e) => e.tipo === 'sync')

  return (
    <div className="tarjeta estado-sistema">
      <h2 className="subtitulo"><Icono nombre="actividad" /> Estado del sistema</h2>
      <dl className="resumen resumen--compacto">
        <div><dt>Base de datos</dt><dd>{conexion.modo === 'firebase' ? 'Cloud Firestore (Firebase)' : 'localStorage (sin backend)'}</dd></div>
        <div><dt>Conexión</dt><dd><EstadoConexion /></dd></div>
        <div><dt>Última sincronización</dt><dd>{hora(conexion.ultimaSync)}</dd></div>
        <div><dt>Primera carga de datos</dt><dd>{sync ? (sync.ms < 1 ? 'menos de 1 ms' : `${sync.ms} ms`) : '—'}</dd></div>
        <div><dt>Reservas en memoria</dt><dd>{reservas.length}</dd></div>
        <div><dt>Versión</dt><dd>{VERSION} · {MODO}</dd></div>
      </dl>

      <h3 className="estado-sistema__sub">Rendimiento (Web Vitals de esta sesión)</h3>
      <ul className="vitals">
        {Object.entries(UMBRALES).map(([nombre, u]) => {
          const valor = resumen.metricas[nombre]
          const nota = calificar(nombre, valor)
          return (
            <li key={nombre} className={`vitals__item vitals__item--${nota}`}>
              <span>{nombre}</span>
              <strong>{valor == null ? '—' : `${valor}${u.unidad ? ` ${u.unidad}` : ''}`}</strong>
              <small>{{ bueno: 'Bueno', mejorar: 'Mejorable', malo: 'Lento', 'sin-dato': 'Sin dato aún' }[nota]}</small>
            </li>
          )
        })}
      </ul>

      <h3 className="estado-sistema__sub">Errores registrados ({resumen.errores.length})</h3>
      {resumen.errores.length === 0 ? (
        <p className="texto-suave">Sin errores en este navegador.</p>
      ) : (
        <ul className="errores">
          {resumen.errores.slice(0, 3).map((e) => (
            <li key={e.en}>
              <code>{new Date(e.en).toLocaleString('es-PE')}</code> {e.origen}: {e.mensaje}
            </li>
          ))}
        </ul>
      )}
      <Boton tam="sm" variante="fantasma" onClick={limpiarMonitoreo}>Limpiar registro</Boton>
    </div>
  )
}
