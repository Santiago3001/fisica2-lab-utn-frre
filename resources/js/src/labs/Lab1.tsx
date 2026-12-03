import type { ChartOptions } from 'chart.js'
import { useMemo, useState } from 'react'
import { Scatter } from 'react-chartjs-2'
import { BarraExportar } from '../components/BarraExportar'
import { EncabezadoLab } from '../components/EncabezadoLab'
import { TablaDatos } from '../components/TablaDatos'
import { Tex } from '../components/Tex'
import { PreviewCotidiano } from '../components/PreviewCotidiano'
import { AreaTexto, Aviso, CampoNumero, Chips, Dato, Figura, Prosa, Seccion, Tarjeta } from '../components/ui'
import { COLORES, fondoBlanco } from '../lib/chart'
import { useGrupo } from '../lib/grupo'
import { imagenGrafico, type Bloque, type Informe } from '../lib/informe'
import { fmt, num, slug } from '../lib/num'
import { promedio } from '../lib/stats'
import { useStoredState } from '../lib/storage'
import { evaluar, filasVacias, type Columna, type FilaTexto } from '../lib/tabla'

const NIVELES = 7 // V1 = V0/8 … V7 = 7V0/8

type Estado = {
  v0: string
  // Potencial realmente medido en cada línea (puede diferir del teórico k·V0/8)
  tensiones?: string[]
  niveles: FilaTexto[][]
  campo: { filas: FilaTexto[]; dv?: string; dl?: string }
  errores?: string
  conclusiones: string
}

const inicial = (): Estado => ({
  v0: '',
  tensiones: Array.from({ length: NIVELES }, () => ''),
  niveles: Array.from({ length: NIVELES }, () => filasVacias(9)),
  campo: { filas: [{ l: '1' }, { l: '0,5' }], dv: '0,01', dl: '0,05' },
  errores: '',
  conclusiones: '',
})

const COLS_PUNTOS: Columna[] = [
  { key: 'x', label: 'x (cm)', negativo: true },
  { key: 'y', label: 'y (cm)', negativo: true },
]

type PuntoGrafico = { x: number; y: number }
type Contorno = { nivel: number; voltaje: number; puntos: PuntoGrafico[]; curva: PuntoGrafico[]; xEn: (y: number) => number | null }

// Construye una spline cúbica monótona x(y): suaviza el contorno sin crear oscilaciones
// entre las lecturas. La tabla conserva los puntos experimentales originales.
function prepararContorno(puntos: PuntoGrafico[], nivel: number, voltaje: number): Contorno | null {
  const porY = [...puntos].sort((a, b) => a.y - b.y)
  const unicos = porY.filter((p, i) => i === 0 || Math.abs(p.y - porY[i - 1].y) > 1e-6)
  if (unicos.length < 2) return null

  const h = unicos.slice(0, -1).map((p, i) => unicos[i + 1].y - p.y)
  const delta = unicos.slice(0, -1).map((p, i) => (unicos[i + 1].x - p.x) / h[i])
  const m = Array(unicos.length).fill(0) as number[]

  if (unicos.length === 2) {
    m[0] = delta[0]
    m[1] = delta[0]
  } else {
    for (let i = 1; i < unicos.length - 1; i++) {
      if (delta[i - 1] * delta[i] <= 0) continue
      const w1 = 2 * h[i] + h[i - 1]
      const w2 = h[i] + 2 * h[i - 1]
      m[i] = (w1 + w2) / (w1 / delta[i - 1] + w2 / delta[i])
    }

    const pendienteExtremo = (h0: number, h1: number, d0: number, d1: number) => {
      let pendiente = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1)
      if (Math.sign(pendiente) !== Math.sign(d0)) pendiente = 0
      else if (Math.sign(d0) !== Math.sign(d1) && Math.abs(pendiente) > Math.abs(3 * d0)) pendiente = 3 * d0
      return pendiente
    }
    m[0] = pendienteExtremo(h[0], h[1], delta[0], delta[1])
    const ultimo = h.length - 1
    m[m.length - 1] = pendienteExtremo(h[ultimo], h[ultimo - 1], delta[ultimo], delta[ultimo - 1])
  }

  const xEn = (y: number): number | null => {
    if (y < unicos[0].y || y > unicos[unicos.length - 1].y) return null
    let i = h.findIndex((_, indice) => y <= unicos[indice + 1].y)
    if (i < 0) i = h.length - 1
    const t = (y - unicos[i].y) / h[i]
    const t2 = t * t
    const t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * unicos[i].x + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * unicos[i + 1].x + (t3 - t2) * h[i] * m[i + 1]
  }

  const curva: PuntoGrafico[] = []
  for (let i = 0; i < h.length; i++) {
    // Muestreo denso de la spline para que el trazo se vea continuo en el gráfico.
    // No agrega mediciones: los únicos datos experimentales son los puntos originales.
    const pasos = 32
    for (let j = 0; j < pasos; j++) {
      const y = unicos[i].y + (h[i] * j) / pasos
      const x = xEn(y)
      if (x != null) curva.push({ x, y })
    }
  }
  curva.push(unicos[unicos.length - 1])
  return { nivel, voltaje, puntos: unicos, curva, xEn }
}

function potencialEn(x: number, y: number, contornos: Contorno[]): number | null {
  const muestras = contornos
    .map((contorno) => ({ x: contorno.xEn(y), v: contorno.voltaje }))
    .filter((p): p is { x: number; v: number } => p.x != null)
    .sort((a, b) => a.x - b.x)
  if (muestras.length < 2) return null

  let izquierda = 0
  while (izquierda < muestras.length - 2 && x > muestras[izquierda + 1].x) izquierda++
  const a = muestras[izquierda]
  const b = muestras[izquierda + 1]
  const dx = b.x - a.x
  if (Math.abs(dx) < 1e-5) return null
  return a.v + ((x - a.x) / dx) * (b.v - a.v)
}

function direccionCampo(x: number, y: number, contornos: Contorno[]): PuntoGrafico | null {
  const h = 0.04
  const xp = potencialEn(x + h, y, contornos)
  const xm = potencialEn(x - h, y, contornos)
  const yp = potencialEn(x, y + h, contornos)
  const ym = potencialEn(x, y - h, contornos)
  if (xp == null || xm == null || yp == null || ym == null) return null
  const ex = -(xp - xm) / (2 * h)
  const ey = -(yp - ym) / (2 * h)
  const magnitud = Math.hypot(ex, ey)
  return magnitud > 1e-8 ? { x: ex / magnitud, y: ey / magnitud } : null
}

// Integra E = −∇V desde el lado de mayor potencial hasta el de menor potencial.
function integrarLineaCampo(semillaY: number, contornos: Contorno[]): PuntoGrafico[] {
  if (contornos.length < 2) return []
  const alto = contornos.reduce((a, b) => (a.voltaje > b.voltaje ? a : b))
  const bajo = contornos.reduce((a, b) => (a.voltaje < b.voltaje ? a : b))
  const xAlto = alto.xEn(semillaY)
  const xBajo = bajo.xEn(semillaY)
  if (xAlto == null || xBajo == null) return []

  const vIzq = potencialEn(xAlto - 0.5, semillaY, contornos)
  const vDer = potencialEn(xAlto + 0.5, semillaY, contornos)
  const ladoAlto = vIzq != null && vDer != null && vIzq > vDer ? -1 : 1
  const vIzqBajo = potencialEn(xBajo - 0.5, semillaY, contornos)
  const vDerBajo = potencialEn(xBajo + 0.5, semillaY, contornos)
  const ladoBajo = vIzqBajo != null && vDerBajo != null && vIzqBajo < vDerBajo ? -1 : 1
  let punto = { x: xAlto + ladoAlto * 0.2, y: semillaY }
  const salida = [punto]
  const limiteY = Math.min(...alto.puntos.map((p) => p.y)) + 0.12
  const maximoY = Math.max(...alto.puntos.map((p) => p.y)) - 0.12
  const paso = 0.08

  for (let n = 0; n < 900; n++) {
    const k1 = direccionCampo(punto.x, punto.y, contornos)
    if (!k1) break
    const k2 = direccionCampo(punto.x + (k1.x * paso) / 2, punto.y + (k1.y * paso) / 2, contornos)
    const k3 = k2 && direccionCampo(punto.x + (k2.x * paso) / 2, punto.y + (k2.y * paso) / 2, contornos)
    const k4 = k3 && direccionCampo(punto.x + k3.x * paso, punto.y + k3.y * paso, contornos)
    if (!k2 || !k3 || !k4) break
    punto = {
      x: punto.x + (paso / 6) * (k1.x + 2 * k2.x + 2 * k3.x + k4.x),
      y: punto.y + (paso / 6) * (k1.y + 2 * k2.y + 2 * k3.y + k4.y),
    }
    if (punto.y < limiteY || punto.y > maximoY) break
    salida.push(punto)
    const xContornoBajo = bajo.xEn(punto.y)
    if (xContornoBajo == null) break
    if (ladoBajo * (punto.x - xContornoBajo) >= 0) break
  }
  return salida.length >= 2 ? salida : []
}

function lineasDeCampo(contornos: Contorno[]): PuntoGrafico[][] {
  if (contornos.length < 2) return []
  const limite = Math.min(...contornos.flatMap((c) => c.puntos.map((p) => p.y)))
  const maximo = Math.max(...contornos.flatMap((c) => c.puntos.map((p) => p.y)))
  return [0.16, 0.32, 0.5, 0.68, 0.84]
    .map((fraccion) => integrarLineaCampo(limite + (maximo - limite) * fraccion, contornos))
    .filter((linea) => linea.length > 1)
}

// Propagación para un cociente E = V/L:  ΔE/E = √((ΔV/V)² + (ΔL/L)²)
function errorCociente(e: number | null, v: number | null, l: number | null, dv: number | null, dl: number | null) {
  if (e == null || v == null || l == null || dv == null || dl == null || v === 0 || l === 0) return null
  return Math.abs(e) * Math.hypot(dv / v, dl / l)
}

// Las distancias se cargan en cm y el campo sale en V/m (×100), como en los informes de la cátedra.
function columnasCampo(dv: number | null, dl: number | null): Columna[] {
  const vm = (v: number | null, l: number | null) => (v == null || l == null || l === 0 ? null : (v / l) * 100)
  return [
    { key: 'l', label: 'Long. (cm)' },
    { key: 'vx', label: 'ΔVx (V)', negativo: true },
    { key: 'ex', label: 'Ex (V/m)', calc: (f) => vm(f.vx, f.l), dec: 2 },
    { key: 'dex', label: '± Ex (V/m)', calc: (f) => errorCociente(f.ex, f.vx, f.l, dv, dl), dec: 2 },
    { key: 'vy', label: 'ΔVy (V)', negativo: true },
    { key: 'ey', label: 'Ey (V/m)', calc: (f) => vm(f.vy, f.l), dec: 2 },
    { key: 'dey', label: '± Ey (V/m)', calc: (f) => errorCociente(f.ey, f.vy, f.l, dv, dl), dec: 2 },
    { key: 'em', label: '|E| (V/m)', calc: (f) => (f.ex == null || f.ey == null ? null : Math.hypot(f.ex, f.ey)), dec: 2 },
    {
      key: 'ang',
      label: 'Ángulo (°)',
      calc: (f) => (f.ex == null || f.ey == null ? null : (Math.atan2(f.ey, f.ex) * 180) / Math.PI),
      dec: 1,
    },
  ]
}

const OPCIONES_GRAFICO: ChartOptions<'scatter'> = {
  plugins: {
    title: { display: true, text: 'Líneas equipotenciales' },
    legend: { position: 'bottom', labels: { boxWidth: 12, filter: (item) => item.text.trim() !== '' } },
  },
}

export default function Lab1() {
  const [grupo] = useGrupo()
  const [e, setE] = useStoredState<Estado>('fisica2:lab1', inicial)
  const [nivel, setNivel] = useState('0')

  const v0 = num(e.v0)
  const tensiones = e.tensiones ?? []
  const tensionTeorica = (k: number) => (v0 == null ? null : ((k + 1) * v0) / 8)
  const tensionNivel = (k: number) => num(tensiones[k]) ?? tensionTeorica(k)
  const etiquetaNivel = (k: number) => {
    const v = tensionNivel(k)
    return `V${k + 1}${v != null ? ` = ${fmt(v, 2)} V` : ''}`
  }
  const setTension = (k: number, v: string) =>
    setE({ ...e, tensiones: Array.from({ length: NIVELES }, (_, i) => (i === k ? v : (tensiones[i] ?? ''))) })

  const contornos = e.niveles
    .map((filas, k) => {
      const puntos = evaluar(COLS_PUNTOS, filas)
        .filter((p) => p.x != null && p.y != null)
        .map((p) => ({ x: p.x!, y: p.y! }))
      const voltaje = tensionNivel(k)
      return voltaje == null ? null : prepararContorno(puntos, k, voltaje)
    })
    .filter((contorno): contorno is Contorno => contorno != null)
  const trayectoriasCampo = lineasDeCampo(contornos)
  const alcance = Math.max(1, ...contornos.flatMap((c) => c.curva.flatMap((p) => [Math.abs(p.x), Math.abs(p.y)]))) + 1
  const dv = num(e.campo.dv ?? '0,01')
  const dl = num(e.campo.dl ?? '0,05')
  const colsCampo = useMemo(() => columnasCampo(dv, dl), [dv, dl])
  const campo = useMemo(() => evaluar(colsCampo, e.campo.filas), [colsCampo, e.campo.filas])
  const eMedio = promedio(campo.map((f) => f.em))
  const discrepancia =
    campo[0]?.em != null && campo[1]?.em != null && eMedio ? (Math.abs(campo[0].em - campo[1].em) / eMedio) * 100 : null
  const datos = {
    datasets: [
      ...contornos.flatMap((contorno) => [
        {
          label: `V${contorno.nivel + 1} = ${fmt(contorno.voltaje, 2)} V`,
          data: contorno.curva,
          showLine: true,
          tension: 0,
          borderColor: COLORES[contorno.nivel % COLORES.length],
          backgroundColor: COLORES[contorno.nivel % COLORES.length],
          borderWidth: 2.5,
          pointRadius: 0,
          order: 2,
        },
        {
          label: ' ',
          data: contorno.puntos,
          showLine: false,
          borderColor: COLORES[contorno.nivel % COLORES.length],
          backgroundColor: COLORES[contorno.nivel % COLORES.length],
          pointRadius: 3,
          order: 1,
        },
      ]),
      ...trayectoriasCampo.flatMap((linea, i) => {
        const indice = Math.floor((linea.length - 1) * 0.62)
        const flecha = linea[indice]
        const antes = linea[Math.max(0, indice - 1)]
        const despues = linea[Math.min(linea.length - 1, indice + 1)]
        const rotacion = (Math.atan2(despues.x - antes.x, despues.y - antes.y) * 180) / Math.PI
        return [
          {
            label: i === 0 ? 'Líneas de campo (sentido + → −)' : ' ',
            data: linea,
            showLine: true,
            tension: 0,
            borderColor: '#dc2626',
            backgroundColor: '#dc2626',
            borderWidth: 1.6,
            borderDash: [5, 4],
            pointRadius: 0,
            order: 3,
          },
          {
            label: ' ',
            data: [flecha],
            showLine: false,
            pointStyle: 'triangle' as const,
            pointRotation: rotacion,
            pointRadius: 7,
            borderColor: '#b91c1c',
            backgroundColor: '#dc2626',
            order: 4,
          },
        ]
      }),
    ],
  }
  const opcionesGrafico: ChartOptions<'scatter'> = {
    ...OPCIONES_GRAFICO,
    plugins: { ...OPCIONES_GRAFICO.plugins, title: { display: true, text: 'Equipotenciales (líneas continuas) y campo eléctrico (flechas + → −)' } },
    aspectRatio: 1,
    scales: {
      x: { min: -alcance, max: alcance, title: { display: true, text: 'x (cm)' } },
      y: { min: -alcance, max: alcance, title: { display: true, text: 'y (cm)' } },
    },
  }

  const setNivelFilas = (k: number, filas: FilaTexto[]) =>
    setE({ ...e, niveles: e.niveles.map((n, i) => (i === k ? filas : n)) })

  const armar = (): Informe => {
    const maxFilas = Math.max(...e.niveles.map((n) => n.length))
    const evaluados = e.niveles.map((n) => evaluar(COLS_PUNTOS, n))
    const cabecera = ['Lectura', ...Array.from({ length: NIVELES }, (_, k) => [`V${k + 1} x (cm)`, `V${k + 1} y (cm)`]).flat()]
    const filas = Array.from({ length: maxFilas }, (_, i) => [
      i + 1,
      ...evaluados.flatMap((n) => [n[i]?.x ?? null, n[i]?.y ?? null]),
    ])
    const bloques: Bloque[] = [
      { tipo: 'titulo', texto: '1. Construcción de las líneas equipotenciales' },
      {
        tipo: 'pares',
        titulo: 'Tensiones de cada línea equipotencial',
        filas: [
          ['Valor de la fuente V0', v0 != null ? `${fmt(v0)} V` : '—'],
          // Si el grupo cargó el potencial medido se informa solo ese; si no, el de la guía (k·V0/8).
          ...Array.from({ length: NIVELES }, (_, k): [string, string] =>
            num(tensiones[k]) != null
              ? [`V${k + 1} (medido)`, `${fmt(tensionNivel(k), 2)} V`]
              : [`V${k + 1} = ${k + 1}·V0/8`, `${fmt(tensionTeorica(k), 2)} V`],
          ),
        ],
      },
      { tipo: 'tabla', titulo: 'Tabla 1: coordenadas de los puntos de igual potencial', hoja: 'Equipotenciales', cabecera, filas },
      imagenGrafico({ data: datos, options: opcionesGrafico }, 'Gráfico: líneas equipotenciales y líneas de campo'),
      { tipo: 'titulo', texto: '2. Cálculo del campo eléctrico' },
      { tipo: 'texto', texto: `Apreciación de los instrumentos: δV = ${fmt(dv)} V, δL = ${fmt(dl)} cm.` },
      {
        tipo: 'tabla',
        titulo: 'Tabla 2: componentes del campo eléctrico',
        hoja: 'Campo electrico',
        cabecera: colsCampo.map((c) => c.label),
        filas: campo.map((f) => colsCampo.map((c) => f[c.key])),
      },
      {
        tipo: 'pares',
        titulo: 'Resultados del campo eléctrico',
        filas: [
          ['|E| promedio', `${fmt(eMedio, 2)} V/m`],
          ['Discrepancia entre 1 cm y 0,5 cm', discrepancia != null ? `${fmt(discrepancia, 1)} %` : '—'],
        ],
      },
      { tipo: 'titulo', texto: '3. Análisis de errores' },
      { tipo: 'texto', texto: e.errores ?? '' },
      { tipo: 'titulo', texto: '4. Conclusiones' },
      { tipo: 'texto', texto: e.conclusiones },
    ]
    return {
      numero: 1,
      tema: 'POTENCIAL ELÉCTRICO. MAPEO DEL CAMPO ELÉCTRICO',
      archivo: slug(`Lab1_Campo-electrico_Com-${grupo.comision}_Grupo-${grupo.grupo}`),
      bloques,
    }
  }

  return (
    <div>
      <EncabezadoLab
        numero={1}
        tema="Potencial eléctrico. Mapeo del campo eléctrico"
        objetivo="Analizar el espectro del campo eléctrico en un plano producido por una distribución de carga, a partir del trazado de líneas equipotenciales."
      />

      <div className="space-y-3">
        <Seccion titulo="Fundamentos teóricos" icono="📘">
          <Prosa>
            <p>
              <b>El campo eléctrico como gradiente del potencial.</b> Si entre dos puntos separados una distancia{' '}
              <Tex>{'d\\ell'}</Tex> el campo puede considerarse constante:
            </p>
            <Tex block>{'dV = -\\vec E\\cdot d\\vec\\ell = -E\\cos\\theta\\, d\\ell \\quad\\Rightarrow\\quad \\frac{dV}{d\\ell} = -E\\cos\\theta'}</Tex>
            <ul>
              <li>
                Si <Tex>{'d\\vec\\ell'}</Tex> es tangente a una equipotencial: <Tex>{'\\left|\\frac{dV}{d\\ell}\\right| = 0'}</Tex>.
              </li>
              <li>
                Si <Tex>{'d\\vec\\ell'}</Tex> es normal a la equipotencial, la variación es máxima: <Tex>{'\\left|\\frac{dV}{d\\ell}\\right|_{\\max} = E'}</Tex>.
              </li>
            </ul>
            <p>En coordenadas cartesianas, comparando con el diferencial total de V(x, y, z):</p>
            <Tex block>{'E_x = -\\frac{\\partial V}{\\partial x}\\qquad E_y = -\\frac{\\partial V}{\\partial y}\\qquad E_z = -\\frac{\\partial V}{\\partial z}'}</Tex>
            <Tex block>{'\\vec E = -\\nabla V(x,y,z)'}</Tex>
            <p>
              El gradiente apunta hacia donde V crece más rápido y es perpendicular a las superficies equipotenciales; el signo
              negativo indica que <b>E apunta hacia donde el potencial disminuye</b>.
            </p>
            <p>
              <b>Superficies equipotenciales.</b> Sobre una línea con <Tex>{'V(x,y)=\\text{cte}'}</Tex> se cumple{' '}
              <Tex>{'dV = -E_x\\,dx - E_y\\,dy = 0'}</Tex>, de donde
            </p>
            <Tex block>{'\\left.\\frac{dy}{dx}\\right|_{\\text{equip.}} = -\\frac{E_x}{E_y} \\qquad\\qquad \\left.\\frac{dy}{dx}\\right|_{\\text{línea de fuerza}} = \\frac{E_y}{E_x}'}</Tex>
            <p>
              Líneas de fuerza y equipotenciales son <b>familias ortogonales</b>: en cada intersección sus pendientes cumplen{' '}
              <Tex>{'m_1 = -1/m_2'}</Tex>. En eso se basa la experiencia.
            </p>
          </Prosa>
        </Seccion>

        <Seccion titulo="Aplicaciones" icono="📱">
          <PreviewCotidiano escena="campo" />
        </Seccion>

        <Seccion titulo="Materiales y armado" icono="🔧">
          <Prosa>
            <p><b>Materiales:</b> fuente de CC, cuba de vidrio con agua y electrodos, papel milimetrado tamaño oficio, multímetro y cables.</p>
            <ol>
              <li>Lavar la cuba con agua potable y llenarla hasta unos 5 mm de altura.</li>
              <li>Colocar debajo el papel milimetrado con los ejes coordenados (por ejemplo, con el origen en el centro de la hoja).</li>
              <li>Fijar los electrodos limpios al borde de la cuba y registrar su posición sobre el papel.</li>
              <li>Armar el circuito y verificar la escala del voltímetro. <b>Pedir autorización al docente antes de conectar la fuente.</b></li>
              <li>Tomar como referencia (V = 0) el electrodo conectado al borne (−); el otro borne va a la punta exploradora.</li>
              <li>Dividir V0 en ocho partes y buscar al menos 8 puntos para cada potencial V1 = V0/8, V2 = 2V0/8, …, V7 = 7V0/8.</li>
            </ol>
          </Prosa>
          <div className="grid gap-2 sm:grid-cols-2">
            <Figura src="lab1-montaje.png" pie="Cuba con electrodos sobre el papel milimetrado" />
            <Figura src="lab1-circuito.jpg" pie="Esquema del circuito" />
            <Figura src="lab1-medicion.png" pie="Búsqueda de puntos de igual potencial" />
            <Figura src="lab1-curva-compensada.jpg" pie="Curva compensada por los puntos medidos" />
          </div>
          <Aviso tipo="alerta">
            La punta exploradora debe estar limpia, vertical y siempre a la misma profundidad. Verificá que la escala del voltímetro sea la adecuada.
          </Aviso>
        </Seccion>

        <Tarjeta titulo="1 · Líneas equipotenciales">
          <div className="grid gap-4 sm:grid-cols-[14rem_1fr]">
            <CampoNumero label="Valor de la fuente V0" unidad="V" valor={e.v0} onChange={(v0) => setE({ ...e, v0 })} />
            <div className="text-sm text-slate-600 sm:self-end sm:pb-2">
              Cada curva une puntos que tienen el mismo potencial mediante una interpolación cúbica suave que evita ondulaciones artificiales. Los puntos visibles son las mediciones; el trazo entre ellos es una guía interpolada. Las flechas rojas muestran líneas de campo estimadas a partir del gradiente del potencial.
            </div>
          </div>
          <div className="mt-3">
            <Aviso>
              <b>Numeración de las equipotenciales (según la guía):</b> se toma como referencia el electrodo conectado al borne (−) del voltímetro (V = 0), y los niveles teóricos se dividen en octavos de V0. El gráfico etiqueta cada curva con la tensión medida que se cargó.
            </Aviso>
          </div>

          <div className="mt-4">
            <Chips
              opciones={Array.from({ length: NIVELES }, (_, k) => ({ id: String(k), label: etiquetaNivel(k) }))}
              valor={nivel}
              onChange={setNivel}
            />
          </div>
          <div className="mt-3 grid grid-cols-[1fr_auto] items-end gap-3 sm:max-w-md">
            <CampoNumero
              label={`Potencial medido de V${Number(nivel) + 1} (opcional)`}
              unidad="V"
              valor={tensiones[Number(nivel)] ?? ''}
              onChange={(v) => setTension(Number(nivel), v)}
              placeholder={tensionTeorica(Number(nivel)) != null ? `teórico ${fmt(tensionTeorica(Number(nivel)), 2)}` : ''}
            />
          </div>
          <div className="mt-3">
            <TablaDatos
              columnas={COLS_PUNTOS}
              filas={e.niveles[Number(nivel)]}
              onChange={(f) => setNivelFilas(Number(nivel), f)}
              tituloFila="Lectura"
              editableFilas
            />
          </div>

          <div className="mx-auto mt-5 aspect-square w-full max-w-[42rem]">
            <Scatter
              data={datos}
              plugins={[fondoBlanco]}
              options={{ ...opcionesGrafico, animation: { duration: 250 } }}
            />
          </div>
          <Figura src="lab1-ejemplo.jpg" pie="Ejemplo de equipotenciales y líneas de fuerza trazadas en papel" className="mt-4" />
          <Aviso>
            Las curvas equipotenciales se interpolan por las coordenadas medidas y mantienen el mismo potencial. Como en los mapas de contorno de los textos, las líneas de campo cruzan las equipotenciales aproximadamente a 90° y apuntan hacia potencial menor. La interpolación no reemplaza mediciones: si una curva tiene mucha curvatura, conviene medir más puntos en esa zona. Donde las equipotenciales están más juntas, el campo es más intenso. Las líneas rojas se estiman integrando <Tex>{'\\vec E=-\\nabla V'}</Tex>.
          </Aviso>
        </Tarjeta>

        <Tarjeta titulo="2 · Cálculo del campo eléctrico">
          <Prosa>
            <p>
              Elegí un punto entre los electrodos y apoyá allí la punta conectada al borne (−). Colocá la otra a 1 cm en dirección
              horizontal y registrá ΔVx; repetí a 0,5 cm. Hacé lo mismo en la dirección perpendicular (ΔVy).
            </p>
            <Tex block>{'E_x \\approx \\frac{\\Delta V_x}{\\Delta x}\\qquad E_y \\approx \\frac{\\Delta V_y}{\\Delta y}\\qquad |\\vec E| = \\sqrt{E_x^2 + E_y^2}'}</Tex>
            <p>Error de cada componente, propagado para un cociente:</p>
            <Tex block>{'\\frac{\\delta E}{E} = \\sqrt{\\left(\\frac{\\delta V}{V}\\right)^2 + \\left(\\frac{\\delta L}{L}\\right)^2}'}</Tex>
          </Prosa>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <CampoNumero label="Apreciación δV" unidad="V" valor={e.campo.dv ?? '0,01'} onChange={(dv) => setE({ ...e, campo: { ...e.campo, dv } })} />
            <CampoNumero label="Apreciación δL" unidad="cm" valor={e.campo.dl ?? '0,05'} onChange={(dl) => setE({ ...e, campo: { ...e.campo, dl } })} />
          </div>
          <div className="mt-4">
            <TablaDatos
              columnas={colsCampo}
              filas={e.campo.filas}
              onChange={(filas) => setE({ ...e, campo: { ...e.campo, filas } })}
              tituloFila="Med."
              editableFilas
              minFilas={2}
            />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Dato label="|E| con 1 cm" valor={`${fmt(campo[0]?.em, 1)} V/m`} destacado />
            <Dato label="|E| con 0,5 cm" valor={`${fmt(campo[1]?.em, 1)} V/m`} destacado />
            <Dato label="|E| promedio" valor={`${fmt(eMedio, 1)} V/m`} />
            <Dato label="Discrepancia 1 cm vs 0,5 cm" valor={discrepancia != null ? `${fmt(discrepancia, 1)} %` : '—'} />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            El ángulo se mide desde el eje +x. El sentido real de E es hacia donde el potencial disminuye.
          </p>
        </Tarjeta>

        <Tarjeta titulo="3 · Análisis de errores y conclusiones">
          <div className="space-y-3">
            <AreaTexto label="Análisis de errores (fuentes de error, comparación entre 1 cm y 0,5 cm)" valor={e.errores ?? ''} onChange={(errores) => setE({ ...e, errores })} filas={4} />
            <AreaTexto label="Conclusiones del grupo (se incluyen en el informe)" valor={e.conclusiones} onChange={(conclusiones) => setE({ ...e, conclusiones })} filas={5} />
          </div>
        </Tarjeta>
      </div>

      <BarraExportar armar={armar} onReiniciar={() => setE(inicial())} />
    </div>
  )
}
