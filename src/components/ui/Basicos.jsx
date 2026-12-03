import { ESTADOS } from '../../utils/reservas.js'
import { Icono } from './Icono.jsx'

export function Insignia({ estado }) {
  const e = ESTADOS[estado] ?? { etiqueta: estado, tono: 'neutro' }
  return <span className={`insignia insignia--${e.tono}`}>{e.etiqueta}</span>
}

/** Campo de formulario con etiqueta, ayuda y mensaje de error accesible. */
export function Campo({ id, etiqueta, error, ayuda, children }) {
  return (
    <div className={`campo ${error ? 'campo--error' : ''}`}>
      <label htmlFor={id}>{etiqueta}</label>
      {children}
      {error ? (
        <p className="campo__error" id={`${id}-error`} role="alert">
          <Icono nombre="alerta" tam={14} /> {error}
        </p>
      ) : (
        ayuda && <p className="campo__ayuda">{ayuda}</p>
      )}
    </div>
  )
}

export function TarjetaDato({ icono, etiqueta, valor, detalle }) {
  return (
    <div className="dato">
      <span className="dato__icono">
        <Icono nombre={icono} />
      </span>
      <div>
        <p className="dato__etiqueta">{etiqueta}</p>
        <p className="dato__valor">{valor}</p>
        {detalle && <p className="dato__detalle">{detalle}</p>}
      </div>
    </div>
  )
}

export function Vacio({ icono = 'calendario', titulo, children }) {
  return (
    <div className="vacio">
      <Icono nombre={icono} tam={36} />
      <p className="vacio__titulo">{titulo}</p>
      {children && <p className="vacio__texto">{children}</p>}
    </div>
  )
}

export function Contador({ valor, onCambiar, min = 1, max = 10, etiqueta }) {
  return (
    <div className="contador" role="group" aria-label={etiqueta}>
      <button type="button" onClick={() => onCambiar(Math.max(min, valor - 1))} disabled={valor <= min} aria-label="Menos">
        −
      </button>
      <output aria-live="polite">{valor}</output>
      <button type="button" onClick={() => onCambiar(Math.min(max, valor + 1))} disabled={valor >= max} aria-label="Más">
        +
      </button>
    </div>
  )
}
