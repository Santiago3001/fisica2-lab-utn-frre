import type { ChartData, ChartOptions } from 'chart.js'
import { useMemo, useState } from 'react'
import { Line, Scatter } from 'react-chartjs-2'
import { BarraExportar } from '../components/BarraExportar'
import { EncabezadoLab } from '../components/EncabezadoLab'
import { TablaDatos } from '../components/TablaDatos'
import { Tex } from '../components/Tex'
import { PreviewCotidiano } from '../components/PreviewCotidiano'
import { AreaTexto, Aviso, CampoNumero, Chips, Dato, Figura, Prosa, Seccion, Tarjeta } from '../components/ui'
import { COLORES, fondoBlanco } from '../lib/chart'
import { useGrupo } from '../lib/grupo'
import { imagenGrafico, type Bloque, type Informe } from '../lib/informe'
import { fmt, fmtU, num, slug } from '../lib/num'
import { cruce, errores, promedio, regresion } from '../lib/stats'
import { useStoredState } from '../lib/storage'
import { evaluar, type Columna, type Fila, type FilaTexto } from '../lib/tabla'

type Config = 'c1' | 'serie' | 'paralelo'
type Proceso = 'carga' | 'descarga'

const CONFIGS: { id: Config; label: string }[] = [
  { id: 'c1', label: 'Solo C1' },
  { id: 'serie', label: 'C1 y C2 en serie' },
  { id: 'paralelo', label: 'C1 y C2 en paralelo' },
]
const PROCESOS: { id: Proceso; label: string }[] = [
  { id: 'carga', label: 'Carga' },
  { id: 'descarga', label: 'Descarga' },
]
const ENSAYOS = CONFIGS.flatMap((c) => PROCESOS.map((p) => ({ config: c.id, proceso: p.id, nombre: `${p.label} · ${c.label}` })))

const SERIES = ['s1', 's2', 's3', 's4']

// n = cantidad de series de lecturas que cargó el grupo (la guía pide repetir 4 veces; muchos grupos cargan 1).
function columnas(n: number): Columna[] {
  const usadas = SERIES.slice(0, n)
  if (n === 1) return [{ key: 't', label: 't (s)' }, { key: 's1', label: 'V (V)' }]
  return [
    { key: 't', label: 't (s)' },
    ...usadas.map((s, i) => ({ key: s, label: `V${i + 1} (V)` })),
    { key: 'prom', label: 'Promedio (V)', calc: (f) => promedio(usadas.map((s) => f[s])) },
  ]
}

// Con una serie se usa la lectura directa; con varias, el promedio.
const valorUsado = (f: Fila) => f.prom ?? f.s1

// Si la τ medida y la teórica (R·C del fabricante) difieren más de 10 veces, casi seguro hay un problema
// con los valores cargados o con los componentes: se avisa para revisarlo o comentarlo en el análisis de errores.
function avisoDesfasaje(tau: number | null, tauTeo: number | null) {
  if (tau == null || tauTeo == null || tauTeo <= 0 || tau <= 0) return null
  const r = tau / tauTeo
  if (r < 10 && r > 0.1) return null
  const veces = r >= 10 ? `${fmt(r, 0)} veces mayor` : `${fmt(1 / r, 0)} veces menor`
  return `La τ medida es ${veces} que la teórica (R·C). Revisá que R esté en kΩ y C en µF; si los valores son correctos, comentalo en el análisis de errores (R o C reales distintos de los nominales, resistencia interna del voltímetro, lectura del cronómetro).`
}

// En el PDF, una tabla larga de una sola serie (t, V) se muestra en dos columnas para que ocupe la mitad de páginas.
function dosColumnas(cabecera: string[], filas: (number | null)[][]) {
  if (cabecera.length !== 2 || filas.length <= 15) return undefined
  const mitad = Math.ceil(filas.length / 2)
  return {
    cabecera: [...cabecera, ...cabecera],
    filas: filas.slice(0, mitad).map((f, i) => [...f, ...(filas[mitad + i] ?? ['', ''])]),
  }
}

// Lecturas cada 10 s hasta 300 s; "Agregar fila" sigue sumando 10 s.
const filasIniciales = (): FilaTexto[] => Array.from({ length: 31 }, (_, i) => ({ t: String(i * 10) }))
const siguienteFila = (filas: FilaTexto[]): FilaTexto => {
  const t = num(filas[filas.length - 1]?.t)
  const t0 = num(filas[filas.length - 2]?.t)
  return { t: t == null ? '' : String(t + (t0 != null && t > t0 ? t - t0 : 10)) }
}

type Estado = {
  v: string
  r: string
  c1: string
  c2: string
  ensayos: Record<string, FilaTexto[]>
  series?: number
  errores?: string
  conclusiones: string
}

const inicial = (): Estado => ({
  v: '',
  r: '',
  c1: '',
  c2: '',
  ensayos: Object.fromEntries(ENSAYOS.map((e) => [`${e.config}-${e.proceso}`, filasIniciales()])),
  series: 1,
  errores: '',
  conclusiones: '',
})

function capacidadEquivalente(config: Config, c1: number | null, c2: number | null) {
  if (c1 == null) return null
  if (config === 'c1') return c1
  if (c2 == null) return null
  return config === 'serie' ? (c1 * c2) / (c1 + c2) : c1 + c2
}

// Determina τ de dos formas: (a) lectura en el gráfico al 0,63·V0 / 37 % que indica la guía, (b) ajuste lineal del logaritmo.
function analizar(filas: FilaTexto[], proceso: Proceso, n: number) {
  const pts = evaluar(columnas(n), filas)
    .filter((f) => f.t != null && valorUsado(f) != null)
    .map((f) => ({ t: f.t!, v: valorUsado(f)! }))
    .sort((a, b) => a.t - b.t)
  if (pts.length < 3) return { pts, vRef: null, objetivo: null, tau: null, tauAjuste: null }
  const ts = pts.map((p) => p.t)
  const vs = pts.map((p) => p.v)

  if (proceso === 'carga') {
    const vRef = promedio(vs.slice(-3))! // valor al que tiende asintóticamente
    const objetivo = 0.63 * vRef
    const usados = pts.filter((p) => p.v < 0.97 * vRef)
    const reg = regresion(usados.map((p) => p.t), usados.map((p) => Math.log(1 - p.v / vRef)))
    return { pts, vRef, objetivo, tau: cruce(ts, vs, objetivo), tauAjuste: reg && reg.m < 0 ? -1 / reg.m : null }
  }
  const vRef = vs[0]
  const objetivo = 0.37 * vRef
  const usados = pts.filter((p) => p.v > 0.03 * vRef)
  const reg = regresion(usados.map((p) => p.t), usados.map((p) => Math.log(p.v)))
  return { pts, vRef, objetivo, tau: cruce(ts, vs, objetivo), tauAjuste: reg && reg.m < 0 ? -1 / reg.m : null }
}

type Analisis = ReturnType<typeof analizar>

function configGrafico(a: Analisis, proceso: Proceso, tauTeo: number | null, vFuente: number | null, titulo: string) {
  const tMax = a.pts.length ? a.pts[a.pts.length - 1].t : 200
  const v0Teo = proceso === 'carga' ? vFuente : (a.vRef ?? vFuente)
  const curva =
    tauTeo && v0Teo != null
      ? Array.from({ length: 101 }, (_, i) => {
          const t = (tMax * i) / 100
          return { x: t, y: proceso === 'carga' ? v0Teo * (1 - Math.exp(-t / tauTeo)) : v0Teo * Math.exp(-t / tauTeo) }
        })
      : []
  const data: ChartData<'scatter'> = {
    datasets: [
      { label: 'Experimental (promedio)', data: a.pts.map((p) => ({ x: p.t, y: p.v })), backgroundColor: COLORES[0], borderColor: COLORES[0], pointRadius: 4 },
      { label: 'Teórica (R·C del fabricante)', data: curva, showLine: true, pointRadius: 0, borderColor: COLORES[1], borderWidth: 2, borderDash: [6, 4] },
      ...(a.objetivo != null
        ? [{ label: `${proceso === 'carga' ? '63' : '37'} % de V`, data: [{ x: 0, y: a.objetivo }, { x: tMax, y: a.objetivo }], showLine: true, pointRadius: 0, borderColor: '#94a3b8', borderWidth: 1 }]
        : []),
      ...(a.tau != null && a.objetivo != null
        ? [{ label: `τ exp = ${fmt(a.tau, 1)} s`, data: [{ x: a.tau, y: 0 }, { x: a.tau, y: a.objetivo }], showLine: true, pointRadius: [0, 6], borderColor: COLORES[3], backgroundColor: COLORES[3], borderWidth: 1.5 }]
        : []),
    ],
  }
  const options: ChartOptions<'scatter'> = {
    plugins: { title: { display: true, text: titulo }, legend: { position: 'bottom', labels: { boxWidth: 12 } } },
    scales: {
      x: { title: { display: true, text: 't (s)' }, min: 0 },
      y: { title: { display: true, text: 'V (volt)' }, min: 0 },
    },
  }
  return { data, options }
}

function Simulador() {
  const [r, setR] = useState(100)
  const [c, setC] = useState(470)
  const [v, setV] = useState(12)
  const tau = (r * 1e3 * c * 1e-6)
  const tMax = Math.max(5 * tau, 1)
  const ts = Array.from({ length: 81 }, (_, i) => (tMax * i) / 80)
  const data: ChartData<'line'> = {
    labels: ts.map((t) => fmt(t, 1)),
    datasets: [
      { label: 'Carga', data: ts.map((t) => v * (1 - Math.exp(-t / tau))), borderColor: COLORES[0], pointRadius: 0, borderWidth: 2 },
      { label: 'Descarga', data: ts.map((t) => v * Math.exp(-t / tau)), borderColor: COLORES[1], pointRadius: 0, borderWidth: 2 },
    ],
  }
  const deslizador = (label: string, valor: number, set: (n: number) => void, min: number, max: number, paso: number, unidad: string) => (
    <label className="block text-sm">
      <span className="flex justify-between font-medium text-slate-700">
        {label} <span className="tabular-nums text-utn-700">{valor} {unidad}</span>
      </span>
      <input type="range" min={min} max={max} step={paso} value={valor} onChange={(e) => set(Number(e.target.value))} className="min-h-11 w-full accent-utn-700" />
    </label>
  )
  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <div className="mb-3 font-semibold text-slate-800">Simulador: probá cómo cambia la curva con R y C</div>
      <div className="grid gap-3 sm:grid-cols-3">
        {deslizador('Resistencia R', r, setR, 10, 500, 10, 'kΩ')}
        {deslizador('Capacidad C', c, setC, 10, 2200, 10, 'µF')}
        {deslizador('Fuente V₀', v, setV, 1, 24, 1, 'V')}
      </div>
      <div className="mt-2 text-center text-sm">
        <Tex>{`\\tau = RC = ${fmt(tau, 2).replace(',', '{,}')}\\ \\text{s}`}</Tex>
      </div>
      <div className="mt-2 h-64">
        <Line
          data={data}
          options={{
            animation: { duration: 150 },
            plugins: { legend: { position: 'bottom' } },
            scales: { x: { title: { display: true, text: 't (s)' }, ticks: { maxTicksLimit: 8 } }, y: { title: { display: true, text: 'V (volt)' }, min: 0 } },
          }}
        />
      </div>
    </div>
  )
}

export default function Lab3() {
  const [grupo] = useGrupo()
  const [e, setE] = useStoredState<Estado>('fisica2:lab3', inicial)
  const [config, setConfig] = useState<Config>('c1')
  const [proceso, setProceso] = useState<Proceso>('carga')

  const vFuente = num(e.v)
  const rOhm = num(e.r) != null ? num(e.r)! * 1e3 : null
  const c1 = num(e.c1)
  const c2 = num(e.c2)
  const nSeries = e.series ?? 1
  const cols = useMemo(() => columnas(nSeries), [nSeries])

  const resultados = useMemo(
    () =>
      ENSAYOS.map((en) => {
        const a = analizar(e.ensayos[`${en.config}-${en.proceso}`], en.proceso, nSeries)
        const ceq = capacidadEquivalente(en.config, c1, c2) // µF, as entered in the form
        const ceqFaradios = ceq != null ? ceq * 1e-6 : null
        const tauTeo = rOhm != null && ceqFaradios != null ? rOhm * ceqFaradios : null
        const cExp = a.tau != null && rOhm ? (a.tau / rOhm) * 1e6 : null
        return { ...en, a, ceq, tauTeo, cExp, err: errores(tauTeo, a.tau), desfasaje: avisoDesfasaje(a.tau, tauTeo) }
      }),
    [e.ensayos, rOhm, c1, c2, nSeries],
  )
  const actual = resultados.find((r) => r.config === config && r.proceso === proceso)!
  const clave = `${config}-${proceso}`
  const grafico = configGrafico(actual.a, proceso, actual.tauTeo, vFuente, actual.nombre)

  const armar = (): Informe => {
    const bloques: Bloque[] = [
      { tipo: 'titulo', texto: '1. Datos del circuito' },
      {
        tipo: 'pares',
        titulo: 'Valores nominales',
        filas: [
          ['Fuente de alimentación CC', `${fmt(vFuente)} V`],
          ['Resistencia R', `${fmt(num(e.r))} kΩ`],
          ['Capacitor C1', `${fmt(c1)} µF`],
          ['Capacitor C2', `${fmt(c2)} µF`],
        ],
      },
      { tipo: 'titulo', texto: '2. Mediciones y gráficos' },
    ]
    for (const r of resultados) {
      if (r.a.pts.length === 0) continue
      const filas = evaluar(cols, e.ensayos[`${r.config}-${r.proceso}`]).filter((f) => valorUsado(f) != null)
      const cabecera = cols.map((c) => c.label)
      const filasTabla = filas.map((f) => cols.map((c) => f[c.key]))
      bloques.push({
        tipo: 'tabla',
        titulo: `Tabla: ${r.nombre}`,
        hoja: r.nombre.replace(' · ', ' ').replace('C1 y C2 en ', ''),
        cabecera,
        filas: filasTabla,
        pdf: dosColumnas(cabecera, filasTabla),
      })
      if (r.desfasaje) bloques.push({ tipo: 'texto', texto: `Advertencia: ${r.desfasaje}` })
      bloques.push(imagenGrafico(configGrafico(r.a, r.proceso, r.tauTeo, vFuente, r.nombre)))
    }
    bloques.push(
      { tipo: 'titulo', texto: '3. Resultados' },
      {
        tipo: 'tabla',
        titulo: 'Constante de tiempo y capacidad',
        hoja: 'Resultados τ',
        cabecera: ['Ensayo', 'Ceq teórica (µF)', 'τ teórica (s)', 'τ gráfico (s)', 'τ ajuste (s)', 'C exp. (µF)', 'Error % τ'],
        filas: resultados.map((r) => [r.nombre, r.ceq, r.tauTeo, r.a.tau, r.a.tauAjuste, r.cExp, r.err?.pct ?? null]),
      },
      { tipo: 'titulo', texto: '4. Análisis de errores' },
      { tipo: 'texto', texto: e.errores ?? '' },
      { tipo: 'titulo', texto: '5. Conclusiones' },
      { tipo: 'texto', texto: e.conclusiones },
    )
    return {
      numero: 3,
      tema: 'ESTUDIO DEL RÉGIMEN TRANSITORIO DEL CIRCUITO RC',
      archivo: slug(`Lab3_Circuito-RC_Com-${grupo.comision}_Grupo-${grupo.grupo}`),
      bloques,
    }
  }

  return (
    <div>
      <EncabezadoLab
        numero={3}
        tema="Régimen transitorio del circuito RC"
        objetivo="Medir la diferencia de potencial sobre el capacitor en función del tiempo durante la carga y la descarga, y determinar su capacidad y la de asociaciones en serie y en paralelo."
      />

      <div className="space-y-3">
        <Seccion titulo="Fundamentos teóricos" icono="📘">
          <Prosa>
            <p>
              Un capacitor son dos conductores separados por un aislante. La carga en un electrodo y la diferencia de potencial
              entre ellos son proporcionales; la constante es la <b>capacidad</b> (en faradios):
            </p>
            <Tex block>{'C = \\frac{Q}{V}'}</Tex>
            <p><b>Asociación de dos capacitores</b></p>
            <Tex block>{'\\text{Serie: }\\ \\frac{1}{C_e} = \\frac{1}{C_1} + \\frac{1}{C_2}\\qquad\\qquad \\text{Paralelo: }\\ C_e = C_1 + C_2'}</Tex>
            <p>
              <b>Carga.</b> Al cerrar el interruptor con el capacitor descargado, por Kirchhoff{' '}
              <Tex>{'V_0 = iR + \\frac{Q}{C}'}</Tex>, con <Tex>{'i = \\frac{dQ}{dt}'}</Tex>:
            </p>
            <Tex block>{'\\begin{gathered} R\\frac{dQ}{dt} + \\frac{Q}{C} = V_0 \\;\\Rightarrow\\; Q(t) = V_0 C\\left(1 - e^{-t/RC}\\right) \\\\ V_C(t) = V_0\\left(1 - e^{-t/RC}\\right) \\end{gathered}'}</Tex>
            <p>
              El producto <Tex>{'\\tau = RC'}</Tex> tiene unidades de tiempo y es la <b>constante de tiempo</b>. Para{' '}
              <Tex>{'t = \\tau'}</Tex>:
            </p>
            <Tex block>{'V_C(\\tau) = V_0\\left(1 - e^{-1}\\right) \\approx 0{,}63\\,V_0'}</Tex>
            <p>Si Ceq está expresada en µF, se convierte a faradios antes de calcular: Ceq(F) = Ceq(µF) × 10⁻⁶. Con R en Ω, τ queda expresada en segundos.</p>
            <p>
              <b>Descarga.</b> Sin fuente, <Tex>{'iR + \\frac{Q}{C} = 0'}</Tex>, y con <Tex>{'Q(0) = Q_0'}</Tex>:
            </p>
            <Tex block>{'\\begin{gathered} Q(t) = Q_0\\,e^{-t/RC},\\qquad V_C(t) = V_0\\,e^{-t/RC} \\\\ V_C(\\tau) \\approx 0{,}37\\,V_0 \\end{gathered}'}</Tex>
            <p>
              Midiendo τ en el gráfico y conociendo R se obtiene la capacidad: <Tex>{'C = \\tau / R'}</Tex>.
            </p>
          </Prosa>
          <div className="mt-4">
            <Simulador />
          </div>
        </Seccion>

        <Seccion titulo="Aplicaciones" icono="📸">
          <PreviewCotidiano escena="rc" />
        </Seccion>

        <Seccion titulo="Materiales y técnica operatoria" icono="🔧">
          <Prosa>
            <p><b>Materiales:</b> fuente de CC, plaqueta con circuito RC, voltímetro, cables de conexión y cronómetro.</p>
            <p><b>Carga</b></p>
            <ol>
              <li>Armar el circuito de la Fig. 6 con la plaqueta, respetando la polaridad del capacitor. Registrar V, R y C.</li>
              <li>Verificar que el capacitor esté descargado (si no, cerrar el circuito llevando la punta P al punto b).</li>
              <li>Cerrar el interruptor A y registrar el voltímetro cada 10 s.</li>
              <li>Cortar cuando el voltímetro marque lo mismo durante más de 30 s (tres lecturas seguidas).</li>
              <li>Repetir cuatro veces. Luego agregar C2 en serie y repetir; después C2 en paralelo y repetir.</li>
            </ol>
            <p><b>Descarga</b></p>
            <ol>
              <li>Armar el circuito de la Fig. 7 y verificar que el capacitor esté completamente cargado.</li>
              <li>Registrar V0, abrir A, conectar la punta P al punto a y registrar el voltímetro cada 10 s.</li>
              <li>Cortar cuando la lectura se mantenga más de 30 s.</li>
            </ol>
          </Prosa>
          <div className="grid gap-2 sm:grid-cols-2">
            <Figura src="lab3-circuito-carga.svg" pie="Fig. 6 · Circuito de carga (fuente conectada)" />
            <Figura src="lab3-circuito-descarga.svg" pie="Fig. 7 · Circuito de descarga (fuente desconectada)" />
          </div>
        </Seccion>

        <Tarjeta titulo="1 · Datos del circuito (valores del fabricante)">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <CampoNumero label="Fuente V" unidad="V" valor={e.v} onChange={(v) => setE({ ...e, v })} />
            <CampoNumero label="Resistencia R" unidad="kΩ" valor={e.r} onChange={(r) => setE({ ...e, r })} />
            <CampoNumero label="Capacitor C1" unidad="µF" valor={e.c1} onChange={(c1) => setE({ ...e, c1 })} />
            <CampoNumero label="Capacitor C2" unidad="µF" valor={e.c2} onChange={(c2) => setE({ ...e, c2 })} />
          </div>
        </Tarjeta>

        <Tarjeta titulo="2 · Mediciones">
          <div className="space-y-2">
            <Chips opciones={CONFIGS} valor={config} onChange={setConfig} />
            <Chips opciones={PROCESOS} valor={proceso} onChange={setProceso} />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <span className="text-sm font-medium text-slate-700">Series de lecturas por ensayo:</span>
            <Chips
              opciones={[1, 2, 3, 4].map((n) => ({ id: String(n), label: String(n) }))}
              valor={String(nSeries)}
              onChange={(n) => setE({ ...e, series: Number(n) })}
            />
          </div>
          <p className="mt-2 text-sm text-slate-600">
            Con más de una serie se promedia cada instante. Los tiempos se pueden editar y "Agregar fila" suma el mismo intervalo.
          </p>
          <div className="mt-3">
            <TablaDatos
              columnas={cols}
              filas={e.ensayos[clave]}
              onChange={(f) => setE({ ...e, ensayos: { ...e.ensayos, [clave]: f } })}
              tituloFila="#"
              editableFilas
              minFilas={3}
              nuevaFila={siguienteFila}
            />
          </div>

          <div className="mt-5 h-80 sm:h-96">
            <Scatter data={grafico.data} options={{ ...grafico.options, animation: { duration: 250 } }} plugins={[fondoBlanco]} />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Dato label={proceso === 'carga' ? 'V final (asíntota)' : 'V inicial V₀'} valor={`${fmt(actual.a.vRef, 2)} V`} />
            <Dato label="τ teórica = R·Ceq" valor={`${fmt(actual.tauTeo, 2)} s`} />
            <p className="col-span-full text-xs text-slate-500">Ceq se ingresa en µF y se convierte a F (×10⁻⁶) antes de calcular τ en segundos.</p>
            <Dato label={`τ del gráfico (${proceso === 'carga' ? '63' : '37'} %)`} valor={`${fmt(actual.a.tau, 2)} s`} destacado />
            <Dato label="τ por ajuste logarítmico" valor={`${fmt(actual.a.tauAjuste, 2)} s`} />
            <Dato label="C experimental = τ/R" valor={`${fmt(actual.cExp, 1)} µF`} destacado />
            <Dato label="Error porcentual de τ" valor={actual.err ? `${fmt(actual.err.pct, 1)} %` : '—'} />
          </div>
          {actual.desfasaje && (
            <div className="mt-3">
              <Aviso tipo="alerta">{actual.desfasaje}</Aviso>
            </div>
          )}
        </Tarjeta>

        <Tarjeta titulo="3 · Resumen de todos los ensayos">
          <div
            className="-mx-4 overflow-x-auto px-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-utn-600 sm:mx-0 sm:px-0"
            role="region"
            aria-label="Resumen de ensayos: tabla desplazable horizontalmente"
            tabIndex={0}
          >
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-slate-100 text-slate-600">
                  {['Ensayo', 'Ceq teórica', 'τ teórica', 'τ gráfico', 'τ ajuste', 'C exp.', 'Error τ'].map((h) => (
                    <th key={h} className="whitespace-nowrap px-2 py-2 text-left font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {resultados.map((r) => (
                  <tr key={r.nombre} className="border-b border-slate-100">
                    <td className="whitespace-nowrap px-2 py-1.5 font-medium">{r.nombre}</td>
                    <td className="px-2 py-1.5 tabular-nums">{fmtU(r.ceq, 'µF', 1)}</td>
                    <td className="px-2 py-1.5 tabular-nums">{fmtU(r.tauTeo, 's', 2)}</td>
                    <td className="px-2 py-1.5 tabular-nums">{fmtU(r.a.tau, 's', 2)}</td>
                    <td className="px-2 py-1.5 tabular-nums">{fmtU(r.a.tauAjuste, 's', 2)}</td>
                    <td className="px-2 py-1.5 tabular-nums">{fmtU(r.cExp, 'µF', 1)}</td>
                    <td className="px-2 py-1.5 tabular-nums">{r.err ? `${fmt(r.err.pct, 1)} %` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-1 text-xs text-slate-500 sm:hidden">Deslizá la tabla horizontalmente para ver las demás columnas.</p>
          <Aviso>
            <b>τ del gráfico:</b> instante en que V alcanza el 63 % (carga) o baja al 37 % (descarga), interpolando entre lecturas.{' '}
            <b>τ por ajuste:</b> pendiente de la recta <Tex>{'\\ln(1 - V/V_f)'}</Tex> o <Tex>{'\\ln V'}</Tex> en función de t.
          </Aviso>
        </Tarjeta>

        <Tarjeta titulo="4 · Análisis de errores y conclusiones">
          <div className="space-y-3">
            <AreaTexto
              label="Análisis de errores (tolerancia de los capacitores, valor real de R, lectura de cronómetro y voltímetro…)"
              valor={e.errores ?? ''}
              onChange={(errores) => setE({ ...e, errores })}
              filas={4}
            />
            <AreaTexto label="Conclusiones del grupo (se incluyen en el informe)" valor={e.conclusiones} onChange={(conclusiones) => setE({ ...e, conclusiones })} filas={5} />
          </div>
        </Tarjeta>
      </div>

      <BarraExportar armar={armar} onReiniciar={() => setE(inicial())} />
    </div>
  )
}
