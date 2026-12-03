import { useEffect, useState } from 'react'

/** Devuelve la hora actual y se actualiza cada minuto (para bloquear horarios que ya pasaron). */
export function useAhora(intervaloMs = 60_000) {
  const [ahora, setAhora] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setAhora(new Date()), intervaloMs)
    return () => clearInterval(id)
  }, [intervaloMs])
  return ahora
}
