/** Bloque gris animado que ocupa el lugar del contenido mientras carga (evita saltos de diseño) */
export function Esqueleto({ alto = 16, ancho = '100%', redondo = false, className = '' }) {
  return (
    <span
      className={`esqueleto ${redondo ? 'esqueleto--redondo' : ''} ${className}`}
      style={{ height: alto, width: ancho }}
      aria-hidden="true"
    />
  )
}

/** Pantalla de carga de una página (código o datos) */
export function CargandoPagina({ texto = 'Cargando…' }) {
  return (
    <section className="contenedor seccion" aria-busy="true" aria-live="polite">
      <p className="sr-only">{texto}</p>
      <Esqueleto alto={14} ancho={180} />
      <Esqueleto alto={36} ancho="55%" className="mt-sm" />
      <div className="esqueleto-rejilla">
        <Esqueleto alto={220} />
        <Esqueleto alto={220} />
      </div>
      <p className="texto-suave esqueleto__texto">{texto}</p>
    </section>
  )
}
