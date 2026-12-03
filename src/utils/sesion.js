// Sesión de administrador simulada (solo para demostración académica).
// En producción se usaría autenticación real en un backend.
const CLAVE = 'reservaya:admin'
export const PIN_DEMO = '2468'

export const sesionAdminActiva = () => {
  try {
    return sessionStorage.getItem(CLAVE) === '1'
  } catch {
    return false
  }
}
export const iniciarSesion = (pin) => {
  if (pin !== PIN_DEMO) return false
  try { sessionStorage.setItem(CLAVE, '1') } catch { /* ignorar */ }
  return true
}
export const cerrarSesion = () => {
  try { sessionStorage.removeItem(CLAVE) } catch { /* ignorar */ }
}
