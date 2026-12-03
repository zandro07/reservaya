import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Boton } from '../components/ui/Boton.jsx'
import { Campo } from '../components/ui/Basicos.jsx'
import { Icono } from '../components/ui/Icono.jsx'
import { PIN_DEMO, iniciarSesion, sesionAdminActiva } from '../utils/sesion.js'

export default function AdminLogin() {
  const navigate = useNavigate()
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [intentos, setIntentos] = useState(0)

  // useEffect: si ya hay sesión, ir directo al panel
  useEffect(() => {
    if (sesionAdminActiva()) navigate('/admin/panel', { replace: true })
  }, [navigate])

  const entrar = (e) => {
    e.preventDefault()
    if (iniciarSesion(pin)) {
      navigate('/admin/panel')
    } else {
      setError('PIN incorrecto. Inténtalo de nuevo.')
      setPin('')
      // Microinteracción: la tarjeta "tiembla" ante un error (cada intento fallido cambia la animación)
      setIntentos((n) => n + 1)
    }
  }

  return (
    <section className="contenedor seccion login">
      <motion.form
        className="tarjeta login__tarjeta"
        onSubmit={entrar}
        noValidate
        initial={false}
        animate={{ x: intentos === 0 ? 0 : intentos % 2 ? [0, -10, 10, -6, 6, 0] : [0, 10, -10, 6, -6, 0] }}
        transition={{ duration: 0.4 }}
      >
        <span className="login__icono"><Icono nombre="candado" tam={28} /></span>
        <h1>Panel del restaurante</h1>
        <p className="texto-suave">Acceso para el personal de recepción y administración.</p>
        <Campo id="pin" etiqueta="PIN de acceso" error={error} ayuda={`Demo: ${PIN_DEMO}`}>
          <input
            id="pin"
            type="password"
            inputMode="numeric"
            maxLength={4}
            autoFocus
            className="pin"
            value={pin}
            onChange={(e) => { setPin(e.target.value.replace(/\D/g, '')); setError('') }}
            aria-invalid={!!error}
          />
        </Campo>
        <Boton type="submit" className="ancho-completo" disabled={pin.length < 4}>Ingresar</Boton>
      </motion.form>
    </section>
  )
}
