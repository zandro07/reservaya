import { Campo } from './ui/Basicos.jsx'

/** Datos de contacto del cliente. Reutilizado por el flujo del cliente y el formulario del administrador. */
export function CamposCliente({ cliente, notas, errores = {}, onCambiar, prefijo = 'c' }) {
  const set = (campo) => (e) => onCambiar({ ...cliente, [campo]: e.target.value })
  const inv = (campo) => ({ 'aria-invalid': !!errores[campo], 'aria-describedby': errores[campo] ? `${prefijo}-${campo}-error` : undefined })

  return (
    <div className="rejilla-campos">
      <Campo id={`${prefijo}-nombre`} etiqueta="Nombre completo" error={errores.nombre}>
        <input id={`${prefijo}-nombre`} autoComplete="name" value={cliente.nombre} onChange={set('nombre')} placeholder="Ej. Lucía Quispe" {...inv('nombre')} />
      </Campo>
      <Campo id={`${prefijo}-telefono`} etiqueta="Celular" error={errores.telefono} ayuda="Te enviaremos la confirmación por WhatsApp">
        <input
          id={`${prefijo}-telefono`}
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          maxLength={11}
          value={cliente.telefono}
          onChange={set('telefono')}
          placeholder="987 654 321"
          {...inv('telefono')}
        />
      </Campo>
      <Campo id={`${prefijo}-email`} etiqueta="Correo (opcional)" error={errores.email}>
        <input id={`${prefijo}-email`} type="email" autoComplete="email" value={cliente.email} onChange={set('email')} placeholder="tu@correo.com" {...inv('email')} />
      </Campo>
      <Campo id={`${prefijo}-notas`} etiqueta="Notas (opcional)" ayuda="Alergias, cumpleaños, silla para bebé…">
        <textarea id={`${prefijo}-notas`} rows={2} value={notas} onChange={(e) => onCambiar(cliente, e.target.value)} />
      </Campo>
    </div>
  )
}
