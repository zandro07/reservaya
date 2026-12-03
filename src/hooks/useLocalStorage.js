import { useEffect, useState } from 'react'

/**
 * Estado sincronizado con localStorage.
 * - useState con inicialización perezosa: lee el valor guardado una sola vez.
 * - useEffect #1: guarda cada cambio.
 * - useEffect #2: escucha el evento "storage" para actualizar en tiempo real
 *   cuando otra pestaña (p. ej. el cliente) crea una reserva mientras el
 *   administrador tiene abierto el panel.
 */
export function useLocalStorage(clave, valorInicial) {
  const [valor, setValor] = useState(() => {
    try {
      const guardado = window.localStorage.getItem(clave)
      if (guardado !== null) return JSON.parse(guardado)
    } catch {
      /* almacenamiento no disponible: usar valor inicial */
    }
    return typeof valorInicial === 'function' ? valorInicial() : valorInicial
  })

  useEffect(() => {
    try {
      window.localStorage.setItem(clave, JSON.stringify(valor))
    } catch {
      /* modo privado o cuota llena */
    }
  }, [clave, valor])

  useEffect(() => {
    const alCambiar = (e) => {
      if (e.key !== clave || e.newValue === null) return
      try {
        setValor(JSON.parse(e.newValue))
      } catch {
        /* valor corrupto: ignorar */
      }
    }
    window.addEventListener('storage', alCambiar)
    return () => window.removeEventListener('storage', alCambiar)
  }, [clave])

  return [valor, setValor]
}
