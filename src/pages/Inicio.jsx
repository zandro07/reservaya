import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useMemo } from 'react'
import { useEstadoReservas } from '../context/contextos.js'
import { Esqueleto } from '../components/ui/Esqueleto.jsx'
import { disponibilidadDelDia } from '../utils/reservas.js'
import { hoyISO } from '../utils/fechas.js'
import { RESTAURANTE } from '../data/seed.js'
import { Icono } from '../components/ui/Icono.jsx'
import { useAhora } from '../hooks/useAhora.js'

const PASOS = [
  { icono: 'calendario', titulo: 'Elige el día', texto: 'Mira el calendario y escoge cuándo vienes.' },
  { icono: 'reloj', titulo: 'Escoge horario y mesa', texto: 'Solo verás horarios con mesas libres, sin sorpresas.' },
  { icono: 'check', titulo: 'Confirma', texto: 'Recibes un código para consultar o cancelar tu reserva.' },
]

export default function Inicio() {
  const { reservas, mesas, config, cargando } = useEstadoReservas()
  const ahora = useAhora()
  const hoy = hoyISO()
  const proximos = useMemo(
    () => disponibilidadDelDia(reservas, mesas, { fecha: hoy, personas: 2, ahora }, config).filter((h) => h.libres > 0).slice(0, 4),
    [reservas, mesas, hoy, ahora, config],
  )

  return (
    <>
      <section className="hero">
        <div className="contenedor hero__contenido">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            <p className="eyebrow">{RESTAURANTE.lema}</p>
            <h1>Tu mesa lista, sin llamadas ni esperas.</h1>
            <p className="hero__texto">
              Reserva en menos de un minuto y consulta la disponibilidad real de {RESTAURANTE.nombre}. Abrimos todos los días de {config.apertura} a {config.cierre}.
            </p>
            <div className="hero__acciones">
              <Link to="/reservar" className="btn btn--primario btn--lg">
                <Icono nombre="calendario" /> <span>Reservar ahora</span>
              </Link>
              <Link to="/mis-reservas" className="btn btn--secundario btn--lg">
                <span>Ver mis reservas</span>
              </Link>
            </div>
          </motion.div>

          <motion.aside
            className="hero__tarjeta"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15, type: 'spring' }}
            aria-label="Disponibilidad para hoy"
          >
            <p className="hero__tarjeta-titulo">
              <span className="pulso" aria-hidden="true" /> Disponible hoy para 2
            </p>
            {cargando ? (
              <div className="hero__slots" aria-busy="true">
                {[1, 2, 3, 4].map((i) => <Esqueleto key={i} alto={40} ancho={72} redondo />)}
              </div>
            ) : proximos.length ? (
              <div className="hero__slots">
                {proximos.map((h) => (
                  <Link key={h.hora} to={`/reservar?fecha=${hoy}&hora=${h.hora}`} className="chip">
                    {h.hora}
                  </Link>
                ))}
              </div>
            ) : (
              <p className="texto-suave">Hoy ya no quedan horarios. ¡Prueba mañana!</p>
            )}
            <ul className="hero__datos">
              <li><Icono nombre="ubicacion" tam={16} /> {RESTAURANTE.direccion}</li>
              <li><Icono nombre="telefono" tam={16} /> {RESTAURANTE.telefono}</li>
            </ul>
          </motion.aside>
        </div>
      </section>

      <section className="contenedor seccion">
        <h2 className="titulo-seccion">¿Cómo funciona?</h2>
        <ol className="pasos-inicio">
          {PASOS.map((p, i) => (
            <motion.li
              key={p.titulo}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
            >
              <span className="pasos-inicio__icono"><Icono nombre={p.icono} /></span>
              <h3>{i + 1}. {p.titulo}</h3>
              <p>{p.texto}</p>
            </motion.li>
          ))}
        </ol>
      </section>
    </>
  )
}
