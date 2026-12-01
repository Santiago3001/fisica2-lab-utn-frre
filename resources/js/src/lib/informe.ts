import type { ChartConfiguration } from 'chart.js'
import { graficoAImagen } from './chart'

// Descripción completa del informe, compartida por las exportaciones Word y Excel.
export type Celda = string | number | null

export type Bloque =
  | { tipo: 'titulo'; texto: string }
  | { tipo: 'texto'; texto: string }
  // pdf: otra disposición de la misma tabla solo para el informe impreso (por ejemplo, en dos columnas)
  | { tipo: 'tabla'; titulo: string; cabecera: string[]; filas: Celda[][]; hoja?: string; pdf?: { cabecera: string[]; filas: Celda[][] } }
  | { tipo: 'pares'; titulo: string; filas: [string, string][] }
  | { tipo: 'imagen'; titulo?: string; dataUrl: string; aspecto: number }

export type Informe = {
  numero: number
  tema: string
  archivo: string
  bloques: Bloque[]
}

// El gráfico del informe se dibuja aparte (no se copia de la pantalla): sale igual desde el celular o la PC
// y no depende de que el gráfico visible ya se haya terminado de dibujar.
export function imagenGrafico(config: { data: unknown; options?: unknown }, titulo?: string): Bloque {
  const { dataUrl, aspecto } = graficoAImagen({ type: 'scatter', ...config } as ChartConfiguration)
  return { tipo: 'imagen', titulo, dataUrl, aspecto }
}
