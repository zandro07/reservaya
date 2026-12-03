import { createContext, useContext } from 'react'

// Se separan dos contextos para optimizar:
//  - ReservasContext: los DATOS (cambian a menudo)
//  - AccionesContext: las FUNCIONES (nunca cambian gracias a useCallback)
// Un componente que solo usa acciones no se vuelve a renderizar cuando cambian los datos.
export const ReservasContext = createContext(null)
export const AccionesContext = createContext(null)
export const ToastContext = createContext(null)

/** Datos globales: reservas, mesas, configuración, estado de carga y conexión */
export function useEstadoReservas() {
  const ctx = useContext(ReservasContext)
  if (!ctx) throw new Error('useEstadoReservas debe usarse dentro de <ReservasProvider>')
  return ctx
}

/** Acciones globales: crear, actualizar, cambiar estado, mesas, configuración */
export function useAccionesReservas() {
  const ctx = useContext(AccionesContext)
  if (!ctx) throw new Error('useAccionesReservas debe usarse dentro de <ReservasProvider>')
  return ctx
}

/** Atajo: datos + acciones juntos */
export function useReservas() {
  const estado = useContext(ReservasContext)
  const acciones = useContext(AccionesContext)
  if (!estado || !acciones) throw new Error('useReservas debe usarse dentro de <ReservasProvider>')
  return { ...estado, ...acciones }
}

/** Muestra notificaciones breves (microinteracción de feedback) */
export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast debe usarse dentro de <ToastProvider>')
  return ctx
}
