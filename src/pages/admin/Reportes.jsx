import { useCallback, useMemo } from 'react'
import { motion } from 'framer-motion'
import { useEstadoReservas, useToast } from '../../context/contextos.js'
import { useLocalStorage } from '../../hooks/useLocalStorage.js'
import { hoyISO } from '../../utils/fechas.js'
import {
  PERIODOS,
  aCSV,
  fechasDelPeriodo,
  reporteCancelaciones,
  reporteHorasPunta,
  reporteMesas,
  reporteOcupacion,
} from '../../utils/reportes.js'
import { GraficoBarras, GraficoBarrasH, GraficoDona } from '../../components/graficos/Graficos.jsx'
import { Boton } from '../../components/ui/Boton.jsx'

function descargarCSV(nombre, filas, columnas) {
  // El BOM (\uFEFF) hace que Excel muestre bien las tildes
  const blob = new Blob(['\uFEFF' + aCSV(filas, columnas)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href: url, download: `${nombre}.csv` })
  a.click()
  URL.revokeObjectURL(url)
}

function Kpi({ valor, texto, tono }) {
  return (
    <div className={`kpi ${tono ? `kpi--${tono}` : ''}`}>
      <strong>{valor}</strong>
      <span>{texto}</span>
    </div>
  )
}

function TarjetaReporte({ numero, titulo, pregunta, onExportar, children, conclusion }) {
  return (
    <motion.section className="tarjeta reporte" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: numero * 0.06 }}>
      <header className="reporte__cabecera">
        <div>
          <h2 className="reporte__titulo"><span>{numero}</span> {titulo}</h2>
          <p className="texto-suave reporte__pregunta">{pregunta}</p>
        </div>
        <Boton tam="sm" variante="fantasma" icono="descargar" onClick={onExportar} aria-label={`Exportar ${titulo} a CSV`}>CSV</Boton>
      </header>
      {children}
      {conclusion && <p className="reporte__conclusion">{conclusion}</p>}
    </motion.section>
  )
}

/**
 * Los 4 reportes del administrador. Se calculan con useMemo a partir de los datos
 * en tiempo real: si entra una reserva nueva, los gráficos se actualizan solos.
 */
export default function Reportes() {
  const { reservas, mesas, config } = useEstadoReservas()
  const toast = useToast()
  const [periodo, setPeriodo] = useLocalStorage('reservaya:admin:periodo', 'ultimos30')
  const hoy = hoyISO()
  const fechas = useMemo(() => fechasDelPeriodo(hoy, PERIODOS[periodo] ?? PERIODOS.ultimos30), [hoy, periodo])

  const ocupacion = useMemo(() => reporteOcupacion(reservas, mesas, config, fechas), [reservas, mesas, config, fechas])
  const horas = useMemo(() => reporteHorasPunta(reservas, config, fechas), [reservas, config, fechas])
  const estados = useMemo(() => reporteCancelaciones(reservas, fechas), [reservas, fechas])
  const usoMesas = useMemo(() => reporteMesas(reservas, mesas, fechas), [reservas, mesas, fechas])

  const exportar = useCallback(
    (nombre, filas, columnas) => {
      descargarCSV(`reservaya-${nombre}-${periodo}`, filas, columnas)
      toast('Reporte descargado en CSV')
    },
    [periodo, toast],
  )

  const mesaTop = usoMesas.filas.reduce((a, b) => (b.reservas > (a?.reservas ?? -1) ? b : a), null)
  const mesaBaja = usoMesas.filas.reduce((a, b) => (b.reservas < (a?.reservas ?? Infinity) ? b : a), null)

  return (
    <div className="reportes">
      <div className="reportes__barra">
        <div className="segmentos" role="tablist" aria-label="Periodo de los reportes">
          {Object.entries(PERIODOS).map(([id, p]) => (
            <button key={id} role="tab" aria-selected={periodo === id} className={periodo === id ? 'activo' : ''} onClick={() => setPeriodo(id)}>
              {periodo === id && <motion.span layoutId="seg-periodo" className="segmentos__fondo" />}
              <span>{p.texto}</span>
            </button>
          ))}
        </div>
        <p className="texto-suave reportes__nota"><span className="pulso" aria-hidden="true" /> Se actualizan en tiempo real</p>
      </div>

      <div className="reportes__rejilla">
        <TarjetaReporte
          numero={1}
          titulo="Ocupación por día"
          pregunta="¿Qué días se llena el restaurante?"
          onExportar={() =>
            exportar('ocupacion', ocupacion.filas, [
              { campo: 'fecha', titulo: 'Fecha' },
              { campo: 'ocupacion', titulo: 'Ocupación (%)' },
              { campo: 'reservas', titulo: 'Reservas' },
              { campo: 'comensales', titulo: 'Comensales' },
            ])
          }
          conclusion={ocupacion.pico?.ocupacion ? `El día más lleno es ${ocupacion.pico.etiqueta} con ${ocupacion.pico.ocupacion}% de ocupación: conviene reforzar el personal ese día.` : null}
        >
          <div className="kpis">
            <Kpi valor={`${ocupacion.promedio}%`} texto="ocupación promedio" />
            <Kpi valor={ocupacion.filas.reduce((s, f) => s + f.comensales, 0)} texto="comensales" />
          </div>
          <GraficoBarras
            descripcion="Ocupación por día en porcentaje"
            etiquetaValor="Ocupación"
            maximo={Math.min(100, Math.max(20, Math.ceil(((ocupacion.pico?.ocupacion ?? 0) + 5) / 10) * 10))}
            formato={(v) => `${v}%`}
            datos={ocupacion.filas.map((f) => ({ etiqueta: f.etiqueta, valor: f.ocupacion, detalle: `${f.reservas} reservas`, destacado: f === ocupacion.pico }))}
          />
        </TarjetaReporte>

        <TarjetaReporte
          numero={2}
          titulo="Horas punta"
          pregunta="¿A qué hora llegan más clientes?"
          onExportar={() =>
            exportar('horas-punta', horas.filas, [
              { campo: 'hora', titulo: 'Hora' },
              { campo: 'reservas', titulo: 'Reservas' },
              { campo: 'comensales', titulo: 'Comensales' },
            ])
          }
          conclusion={horas.punta ? `La hora punta es ${horas.punta.hora} (${horas.punta.reservas} reservas). La cocina debe tener todo listo 30 minutos antes.` : null}
        >
          <div className="kpis">
            <Kpi valor={horas.punta?.hora ?? '—'} texto="hora punta" />
            <Kpi valor={horas.almuerzo} texto="almuerzo" />
            <Kpi valor={horas.cena} texto="cena" />
          </div>
          <GraficoBarras
            descripcion="Reservas por hora del día"
            etiquetaValor="Reservas"
            datos={horas.filas.map((f) => ({ etiqueta: f.etiqueta, valor: f.reservas, detalle: `${f.comensales} comensales`, destacado: f === horas.punta }))}
          />
        </TarjetaReporte>

        <TarjetaReporte
          numero={3}
          titulo="Cancelaciones y no-shows"
          pregunta="¿Cuántas reservas se pierden?"
          onExportar={() =>
            exportar('estados', estados.segmentos, [
              { campo: 'texto', titulo: 'Estado' },
              { campo: 'valor', titulo: 'Reservas' },
            ])
          }
          conclusion={`Se perdieron ${estados.comensalesPerdidos} comensales por cancelaciones o ausencias. ${estados.tasaNoShow > 8 ? 'Recomendación: enviar un recordatorio el mismo día.' : 'La tasa de ausencias está controlada.'}`}
        >
          <div className="kpis">
            <Kpi valor={`${estados.tasaCancelacion}%`} texto="cancelación" tono="error" />
            <Kpi valor={`${estados.tasaNoShow}%`} texto="no asistió" tono="aviso" />
            <Kpi valor={estados.total} texto="reservas" />
          </div>
          <GraficoDona descripcion="Reservas por estado final" segmentos={estados.segmentos} centro={estados.total} subcentro="reservas" />
        </TarjetaReporte>

        <TarjetaReporte
          numero={4}
          titulo="Mesas, zonas y canal"
          pregunta="¿Qué mesas se usan y por dónde reservan?"
          onExportar={() =>
            exportar('mesas', usoMesas.filas, [
              { campo: 'etiqueta', titulo: 'Mesa' },
              { campo: 'zona', titulo: 'Zona' },
              { campo: 'capacidad', titulo: 'Capacidad' },
              { campo: 'reservas', titulo: 'Reservas' },
              { campo: 'comensales', titulo: 'Comensales' },
              { campo: 'aprovechamiento', titulo: 'Sillas usadas (%)' },
            ])
          }
          conclusion={mesaTop && mesaBaja ? `${mesaTop.etiqueta} es la más pedida y ${mesaBaja.etiqueta} la menos usada. El ${usoMesas.canales.porcentajeWeb}% de las reservas llega por la web.` : null}
        >
          <div className="kpis">
            {usoMesas.zonas.map((z) => <Kpi key={z.zona} valor={z.reservas} texto={z.zona.toLowerCase()} />)}
            <Kpi valor={`${usoMesas.canales.porcentajeWeb}%`} texto="por la web" tono="info" />
          </div>
          <GraficoBarrasH
            descripcion="Reservas por mesa"
            etiquetaValor="Reservas"
            datos={usoMesas.filas.map((f) => ({
              etiqueta: f.etiqueta,
              detalle: `${f.zona} · ${f.capacidad}p · ${f.aprovechamiento}% sillas`,
              valor: f.reservas,
              tono: f.zona === 'Terraza' ? 'terraza' : undefined,
            }))}
          />
        </TarjetaReporte>
      </div>
    </div>
  )
}
