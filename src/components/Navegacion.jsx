import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Icono } from './ui/Icono.jsx'
import { RESTAURANTE } from '../data/seed.js'
import { BASE } from '../servicios/entorno.js'

const ENLACES = [
  { a: '/', texto: 'Inicio' },
  { a: '/reservar', texto: 'Reservar' },
  { a: '/mis-reservas', texto: 'Mis reservas' },
  { a: '/admin', texto: 'Administración' },
]

export function Navegacion() {
  const [abierto, setAbierto] = useState(false)
  const { pathname } = useLocation()

  // useEffect: cerrar el menú móvil al navegar
  useEffect(() => setAbierto(false), [pathname])

  return (
    <header className="nav">
      <div className="nav__contenido contenedor">
        <Link to="/" className="marca" aria-label={`${RESTAURANTE.nombre}, inicio`}>
          <img src={`${BASE}favicon.svg`} alt="" width="34" height="34" />
          <span>
            <strong>{RESTAURANTE.nombre}</strong>
            <small>ReservaYa</small>
          </span>
        </Link>
        <nav className="nav__enlaces" aria-label="Principal">
          {ENLACES.map((e) => (
            <NavLink key={e.a} to={e.a} end={e.a === '/'} className={({ isActive }) => (isActive ? 'activo' : '')}>
              {e.texto}
            </NavLink>
          ))}
        </nav>
        <button className="btn-icono nav__menu" onClick={() => setAbierto((v) => !v)} aria-expanded={abierto} aria-label="Menú">
          <Icono nombre={abierto ? 'x' : 'menu'} />
        </button>
      </div>
      <AnimatePresence>
        {abierto && (
          <motion.nav
            className="nav__movil"
            aria-label="Menú móvil"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
          >
            {ENLACES.map((e) => (
              <NavLink key={e.a} to={e.a} end={e.a === '/'} className={({ isActive }) => (isActive ? 'activo' : '')}>
                {e.texto}
              </NavLink>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}

export function Pie() {
  return (
    <footer className="pie">
      <div className="contenedor pie__contenido">
        <p>
          <strong>{RESTAURANTE.nombre}</strong> · {RESTAURANTE.direccion} · {RESTAURANTE.telefono}
        </p>
        <p>Proyecto académico IDAT · Desarrollado por Sandro Camacho</p>
      </div>
    </footer>
  )
}
