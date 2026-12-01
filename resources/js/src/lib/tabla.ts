import { num } from './num'

// Columna de una tabla de mediciones: si tiene `calc` es calculada, si no la carga el alumno.
export type Columna = {
  key: string
  label: string
  calc?: (f: Fila) => number | null
  dec?: number
  // Puede ser negativo (coordenadas): en el celular abre un teclado con signo menos
  negativo?: boolean
}

export type Fila = Record<string, number | null>
export type FilaTexto = Record<string, string>

const div = (a: number | null, b: number | null) => (a == null || b == null || b === 0 ? null : a / b)
const suma = (...xs: (number | null)[]) => (xs.some((x) => x == null) ? null : xs.reduce<number>((a, b) => a + b!, 0))
const mult = (a: number | null, b: number | null) => (a == null || b == null ? null : a * b)
export const op = { div, suma, mult }

export function evaluar(cols: Columna[], filas: FilaTexto[]): Fila[] {
  return filas.map((ft) => {
    const f: Fila = {}
    // Primero las cargadas y después las calculadas (en orden), así una calculada puede usar cualquier entrada.
    for (const c of cols) if (!c.calc) f[c.key] = num(ft[c.key])
    for (const c of cols) if (c.calc) f[c.key] = c.calc(f)
    return f
  })
}

export function filaTieneDatos(cols: Columna[], ft: FilaTexto) {
  return cols.some((c) => !c.calc && (ft[c.key] ?? '').trim() !== '')
}

export const filasVacias = (n: number): FilaTexto[] => Array.from({ length: n }, () => ({}))
