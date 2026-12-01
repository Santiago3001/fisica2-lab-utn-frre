import { Chart, registerables, type ChartConfiguration } from 'chart.js'

Chart.register(...registerables)
Chart.defaults.font.family = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
Chart.defaults.color = '#334155'
Chart.defaults.maintainAspectRatio = false

// Paleta para series (equipotenciales, ensayos, etc.)
export const COLORES = ['#2547a8', '#d97706', '#059669', '#dc2626', '#7c3aed', '#0891b2', '#db2777', '#65a30d']

// Chart.js deja el fondo transparente; para el PDF lo pintamos de blanco.
export const fondoBlanco = {
  id: 'fondoBlanco',
  beforeDraw(chart: Chart) {
    const { ctx } = chart
    ctx.save()
    ctx.globalCompositeOperation = 'destination-over'
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, chart.width, chart.height)
    ctx.restore()
  },
}

// Dibuja un gráfico fuera de pantalla y devuelve la imagen (para incluir en el PDF gráficos que no están visibles).
export function graficoAImagen(config: ChartConfiguration, ancho = 760, alto = 440) {
  const canvas = document.createElement('canvas')
  canvas.width = ancho
  canvas.height = alto
  const chart = new Chart(canvas, {
    ...config,
    options: { ...config.options, responsive: false, animation: false, devicePixelRatio: 1 },
    plugins: [...(config.plugins ?? []), fondoBlanco],
  } as ChartConfiguration)
  const dataUrl = chart.toBase64Image('image/jpeg', 0.92)
  chart.destroy()
  return { dataUrl, aspecto: alto / ancho }
}
