// Utilidades de fechas y horas (sin librerías externas).
// Las fechas se guardan como texto 'YYYY-MM-DD' y las horas como 'HH:MM'
// para evitar problemas de zona horaria al usar localStorage.

export const DIAS_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
export const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

const pad = (n) => String(n).padStart(2, '0')

/** Date -> 'YYYY-MM-DD' (hora local) */
export function aISO(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** 'YYYY-MM-DD' -> Date local a medianoche */
export function desdeISO(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function hoyISO() {
  return aISO(new Date())
}

export function sumarDias(iso, dias) {
  const d = desdeISO(iso)
  d.setDate(d.getDate() + dias)
  return aISO(d)
}

/** 'HH:MM' -> minutos desde medianoche */
export function aMinutos(hora) {
  const [h, m] = hora.split(':').map(Number)
  return h * 60 + m
}

/** minutos -> 'HH:MM' */
export function aHora(minutos) {
  return `${pad(Math.floor(minutos / 60))}:${pad(minutos % 60)}`
}

/** Genera los horarios disponibles del día según la configuración */
export function generarHorarios({ apertura, cierre, intervalo, duracion }) {
  const inicio = aMinutos(apertura)
  // La última reserva debe terminar antes (o justo al) cierre
  const fin = aMinutos(cierre) - duracion
  const horarios = []
  for (let t = inicio; t <= fin; t += intervalo) horarios.push(aHora(t))
  return horarios
}

/** Matriz de semanas (lunes a domingo) para pintar un mes */
export function semanasDelMes(anio, mes) {
  const primero = new Date(anio, mes, 1)
  const desfase = (primero.getDay() + 6) % 7 // lunes = 0
  const inicio = new Date(anio, mes, 1 - desfase)
  const semanas = []
  for (let s = 0; s < 6; s++) {
    const semana = []
    for (let d = 0; d < 7; d++) {
      const dia = new Date(inicio)
      dia.setDate(inicio.getDate() + s * 7 + d)
      semana.push({ iso: aISO(dia), dia: dia.getDate(), delMes: dia.getMonth() === mes })
    }
    semanas.push(semana)
  }
  return semanas
}

const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1)

export function formatoLargo(iso) {
  return mayuscula(desdeISO(iso).toLocaleDateString('es-PE', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }))
}

export function formatoCorto(iso) {
  return desdeISO(iso).toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short' })
}
