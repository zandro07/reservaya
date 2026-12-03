import { Component } from 'react'
import { registrarEvento } from '../servicios/monitoreo.js'
import { BASE } from '../servicios/entorno.js'

/**
 * Captura errores de renderizado de React para que la app no quede en blanco.
 * Registra el error en el monitoreo y muestra un mensaje con opción de reintentar.
 * (Los Error Boundaries todavía se escriben como componentes de clase en React.)
 */
export class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    registrarEvento('error', {
      origen: 'react',
      mensaje: error.message,
      componente: info.componentStack?.split('\n').find((l) => l.trim())?.trim(),
    })
  }

  reintentar = () => this.setState({ error: null })

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="contenedor seccion estrecho error-pantalla" role="alert">
        <h1>Algo salió mal</h1>
        <p className="texto-suave">El error quedó registrado para revisarlo. Puedes intentar de nuevo.</p>
        <pre className="error-pantalla__detalle">{this.state.error.message}</pre>
        <div className="hero__acciones">
          <button className="btn btn--primario btn--md" onClick={this.reintentar}>Reintentar</button>
          <a className="btn btn--secundario btn--md" href={BASE}>Ir al inicio</a>
        </div>
      </div>
    )
  }
}
