import { memo } from 'react'
import { motion } from 'framer-motion'

const identidad = (v) => v

/** Tabla oculta para lectores de pantalla (los gráficos también son accesibles) */
function TablaAccesible({ descripcion, columnas, filas }) {
  return (
    <table className="sr-only">
      <caption>{descripcion}</caption>
      <thead>
        <tr>{columnas.map((c) => <th key={c} scope="col">{c}</th>)}</tr>
      </thead>
      <tbody>
        {filas.map((f) => (
          <tr key={f[0]}>{f.map((v, i) => <td key={i}>{v}</td>)}</tr>
        ))}
      </tbody>
    </table>
  )
}

/** Barras verticales animadas (sin librerías de gráficos: solo CSS y Framer Motion) */
export const GraficoBarras = memo(function GraficoBarras({ datos, formato = identidad, maximo, descripcion, etiquetaValor = 'Valor', alto = 190 }) {
  const max = maximo ?? Math.max(1, ...datos.map((d) => d.valor))
  const saltoEtiqueta = datos.length > 14 ? Math.ceil(datos.length / 7) : 1 // pocas etiquetas para que no se encimen en el celular
  return (
    <figure className="grafico">
      <div className="grafico__barras" style={{ height: alto }} aria-hidden="true">
        {datos.map((d, i) => (
          <div key={d.etiqueta} className="grafico__col" title={`${d.etiqueta}: ${formato(d.valor)}${d.detalle ? ` · ${d.detalle}` : ''}`}>
            <span className="grafico__valor">{d.valor && datos.length <= 14 ? formato(d.valor) : ''}</span>
            <span className="grafico__pista">
              <motion.span
                className={`grafico__barra ${d.destacado ? 'grafico__barra--destacada' : ''}`}
                style={{ height: `${(d.valor / max) * 100}%` }}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ delay: i * 0.015, duration: 0.45, ease: 'easeOut' }}
              />
            </span>
            <span className="grafico__etiqueta">{i % saltoEtiqueta === 0 ? d.etiqueta : ''}</span>
          </div>
        ))}
      </div>
      <p className="grafico__escala">Escala: 0 – {formato(max)}</p>
      <TablaAccesible descripcion={descripcion} columnas={['Dato', etiquetaValor]} filas={datos.map((d) => [d.etiqueta, formato(d.valor)])} />
    </figure>
  )
})

/** Barras horizontales: útil para comparar mesas o zonas */
export const GraficoBarrasH = memo(function GraficoBarrasH({ datos, formato = identidad, descripcion, etiquetaValor = 'Valor' }) {
  const max = Math.max(1, ...datos.map((d) => d.valor))
  return (
    <figure className="grafico">
      <ul className="grafico-h" aria-hidden="true">
        {datos.map((d, i) => (
          <li key={d.etiqueta}>
            <span className="grafico-h__etiqueta">{d.etiqueta}{d.detalle && <small>{d.detalle}</small>}</span>
            <span className="grafico-h__pista">
              <motion.span
                className={`grafico-h__barra ${d.tono ? `grafico-h__barra--${d.tono}` : ''}`}
                initial={{ width: 0 }}
                animate={{ width: `${(d.valor / max) * 100}%` }}
                transition={{ delay: i * 0.04, duration: 0.5, ease: 'easeOut' }}
              />
            </span>
            <span className="grafico-h__valor">{formato(d.valor)}</span>
          </li>
        ))}
      </ul>
      <TablaAccesible descripcion={descripcion} columnas={['Dato', etiquetaValor]} filas={datos.map((d) => [d.etiqueta, formato(d.valor)])} />
    </figure>
  )
})

/** Gráfico de dona con leyenda (proporciones de un total) */
export const GraficoDona = memo(function GraficoDona({ segmentos, centro, subcentro, descripcion }) {
  const total = segmentos.reduce((s, x) => s + x.valor, 0) || 1
  let acumulado = 0
  return (
    <figure className="dona">
      <svg viewBox="0 0 42 42" className="dona__svg" aria-hidden="true">
        <circle cx="21" cy="21" r="15.915" fill="none" stroke="var(--borde)" strokeWidth="6" />
        {segmentos.map((s) => {
          const pct = (s.valor / total) * 100
          const desfase = 25 - acumulado
          acumulado += pct
          return (
            <motion.circle
              key={s.id}
              cx="21"
              cy="21"
              r="15.915"
              fill="none"
              className={`dona__seg dona__seg--${s.tono}`}
              strokeWidth="6"
              strokeDashoffset={desfase}
              initial={{ strokeDasharray: '0 100' }}
              animate={{ strokeDasharray: `${pct} ${100 - pct}` }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
            />
          )
        })}
        <text x="21" y="21" textAnchor="middle" className="dona__centro">{centro}</text>
        <text x="21" y="26.5" textAnchor="middle" className="dona__subcentro">{subcentro}</text>
      </svg>
      <ul className="dona__leyenda">
        {segmentos.map((s) => (
          <li key={s.id}>
            <i className={`dona__punto dona__punto--${s.tono}`} />
            <span>{s.texto}</span>
            <strong>{s.valor}</strong>
            <small>{Math.round((s.valor / total) * 100)}%</small>
          </li>
        ))}
      </ul>
      <TablaAccesible descripcion={descripcion} columnas={['Estado', 'Reservas']} filas={segmentos.map((s) => [s.texto, s.valor])} />
    </figure>
  )
})
