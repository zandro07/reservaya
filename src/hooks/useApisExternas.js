import { useEffect, useState } from 'react'
import { obtenerFeriados, obtenerPronostico } from '../servicios/apis.js'

/**
 * Pronóstico del clima (Open-Meteo) para los próximos 16 días.
 * useEffect hace la petición al montar; la variable "activo" evita
 * actualizar el estado si el componente ya se desmontó.
 */
export function usePronostico() {
  const [estado, setEstado] = useState({ datos: null, cargando: true, error: null })

  useEffect(() => {
    let activo = true
    obtenerPronostico()
      .then((datos) => activo && setEstado({ datos, cargando: false, error: null }))
      .catch((e) => activo && setEstado({ datos: null, cargando: false, error: e.message }))
    return () => {
      activo = false
    }
  }, [])

  return estado
}

/** Clima de una fecha concreta */
export function useClimaDelDia(fecha) {
  const { datos, cargando, error } = usePronostico()
  return {
    clima: datos?.[fecha] ?? null,
    cargando,
    error,
    // La API solo pronostica 16 días: fechas más lejanas no tienen dato
    fueraDeRango: Boolean(datos) && !datos[fecha],
  }
}

/** Feriados del Perú (Nager.Date) del año actual y el siguiente */
export function useFeriados() {
  const [feriados, setFeriados] = useState({})

  useEffect(() => {
    let activo = true
    const anio = new Date().getFullYear()
    Promise.all([obtenerFeriados(anio), obtenerFeriados(anio + 1)]).then(([a, b]) => {
      if (activo) setFeriados({ ...a, ...b })
    })
    return () => {
      activo = false
    }
  }, [])

  return feriados
}
