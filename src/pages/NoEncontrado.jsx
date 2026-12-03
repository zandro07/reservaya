import { Link } from 'react-router-dom'
import { Vacio } from '../components/ui/Basicos.jsx'

export default function NoEncontrado() {
  return (
    <section className="contenedor seccion">
      <Vacio icono="alerta" titulo="Página no encontrada">
        <Link to="/">Volver al inicio</Link>
      </Vacio>
    </section>
  )
}
