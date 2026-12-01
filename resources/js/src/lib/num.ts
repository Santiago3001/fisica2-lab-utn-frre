// Convierte lo que escribe el alumno en número. Acepta coma o punto decimal ("2,5" o "2.5").
export function num(s: string | undefined | null): number | null {
  if (s == null) return null
  const t = s.trim().replace(/\s/g, '').replace(',', '.')
  if (t === '' || t === '-' || t === '.') return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

// Formato argentino (coma decimal). Los valores menores a 1 conservan 4 cifras significativas
// (corrientes en ampere como 0,00089); los extremos van en notación científica.
export function fmt(n: number | null | undefined, dec = 3): string {
  if (n == null || !Number.isFinite(n)) return '—'
  n = limpiar(n)
  const a = Math.abs(n)
  if (a !== 0 && (a < 1e-6 || a >= 1e7)) return n.toExponential(2).replace('.', ',')
  if (a !== 0 && a < 1) return n.toLocaleString('es-AR', { maximumSignificantDigits: 4, useGrouping: false })
  return n.toLocaleString('es-AR', { maximumFractionDigits: dec, useGrouping: false })
}

// Quita los restos de redondeo de la computadora: 1,4e-14 → 0 y 8,879999999999999 → 8,88.
export function limpiar(n: number): number {
  if (Math.abs(n) < 1e-9) return 0
  return Number(n.toPrecision(10))
}

// Valor con unidad; si no hay dato muestra solo "—".
export function fmtU(n: number | null | undefined, unidad: string, dec = 3): string {
  const v = fmt(n, dec)
  return v === '—' ? v : `${v} ${unidad}`
}

export function slug(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}
