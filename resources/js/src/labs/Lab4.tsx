import type { ChartData, ChartOptions } from 'chart.js'
import { useMemo } from 'react'
import { Scatter } from 'react-chartjs-2'
import { BarraExportar } from '../components/BarraExportar'
import { EncabezadoLab } from '../components/EncabezadoLab'
import { TablaDatos } from '../components/TablaDatos'
import { Tex } from '../components/Tex'
import { PreviewCotidiano } from '../components/PreviewCotidiano'
import { CodigoColoresResistencia } from '../components/CodigoColoresResistencia'
import { AreaTexto, Aviso, CampoNumero, Chips, Dato, Figura, Prosa, Seccion, Tarjeta } from '../components/ui'
import { COLORES, fondoBlanco } from '../lib/chart'
import { useGrupo } from '../lib/grupo'
import { imagenGrafico, type Bloque, type Informe } from '../lib/informe'
import { fmt, num, slug } from '../lib/num'
import { errores, promedio, regresion } from '../lib/stats'
import { useStoredState } from '../lib/storage'
import { evaluar, filasVacias, op, type Columna, type Fila, type FilaTexto } from '../lib/tabla'

type Unidad = 'A' | 'mA'

type Estado = {
  unidad: Unidad
  ohm: FilaTexto[]
  serie: { r1: string; r2: string; filas: FilaTexto[]; c: string; d: string }
  paralelo: { r1: string; r2: string; filas: FilaTexto[]; c: string; d: string; e: string }
  errores: string
  conclusiones: string
}

const inicial = (): Estado => ({
  unidad: 'mA',
  ohm: filasVacias(5),
  serie: { r1: '', r2: '', filas: filasVacias(5), c: '', d: '' },
  paralelo: { r1: '', r2: '', filas: filasVacias(5), c: '', d: '', e: '' },
  errores: '',
  conclusiones: '',
})

const factorUnidad = (u: Unidad) => (u === 'mA' ? 1e-3 : 1)

// Las corrientes se cargan en la unidad elegida; las resistencias siempre salen en ohm.
// Las columnas de serie siguen el cuadro de la guía (numeradas como en ella): C) compara la col. 7 con la 10
// y D) la col. 8 con la 9.
function columnasOhmSerie(u: Unidad) {
  const f = factorUnidad(u)
  const aA = (i: number | null) => (i == null ? null : i * f)
  const ohm: Columna[] = [
    { key: 'i', label: `I (${u})` },
    { key: 'vab', label: 'Vab (V)' },
    { key: 'rx', label: 'Rx = Vab/I (Ω)', calc: (r) => op.div(r.vab, aA(r.i)), dec: 2 },
  ]
  const serie: Columna[] = [
    { key: 'i', label: `(2) I (${u})` },
    { key: 'vab', label: '(3) Vab (V)' },
    { key: 'r1', label: '(4) R1 = Vab/I (Ω)', calc: (r) => op.div(r.vab, aA(r.i)), dec: 2 },
    { key: 'vbc', label: '(5) Vbc (V)' },
    { key: 'r2', label: '(6) R2 = Vbc/I (Ω)', calc: (r) => op.div(r.vbc, aA(r.i)), dec: 2 },
    { key: 'vac', label: '(7) Vac (V)' },
    { key: 'rsum', label: '(8) R = R1+R2 (Ω)', calc: (r) => op.suma(r.r1, r.r2), dec: 2 },
    { key: 'req', label: '(9) Vac/I (Ω)', calc: (r) => op.div(r.vac, aA(r.i)), dec: 2 },
    { key: 'vsum', label: '(10) Vab+Vbc (V)', calc: (r) => op.suma(r.vab, r.vbc) },
    { key: 'ri', label: '(11) R·I (V)', calc: (r) => op.mult(r.rsum, aA(r.i)) },
  ]
  return { ohm, serie }
}

// r1/r2: valores de R1 y R2 cargados por el grupo (nominales o medidos con óhmetro).
function columnasParalelo(u: Unidad, r1: number | null, r2: number | null): Columna[] {
  const f = factorUnidad(u)
  const aA = (i: number | null) => (i == null ? null : i * f)
  const desdeA = (i: number | null) => (i == null ? null : i / f)
  return [
    { key: 'i', label: `I (${u})` },
    { key: 'vab', label: 'Vab (V)' },
    { key: 'vcd', label: 'Vcd (V)' },
    { key: 'vac', label: 'Vac (V)' },
    { key: 'vbd', label: 'Vbd (V)' },
    { key: 'i1', label: `I1 (${u})` },
    { key: 'i2', label: `I2 (${u})` },
    { key: 'isum', label: `I1+I2 (${u})`, calc: (r) => op.suma(r.i1, r.i2) },
    { key: 'vr1', label: `Vac/R1 (${u})`, calc: (r) => desdeA(op.div(r.vac, r1)) },
    { key: 'vr2', label: `Vac/R2 (${u})`, calc: (r) => desdeA(op.div(r.vac, r2)) },
    { key: 're', label: 'Re = Vac/I (Ω)', calc: (r) => op.div(r.vac, aA(r.i)), dec: 2 },
  ]
}

function desvio(xs: (number | null)[]) {
  const v = xs.filter((x): x is number => x != null)
  if (v.length < 2) return null
  const m = v.reduce((a, b) => a + b, 0) / v.length
  return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (v.length - 1))
}

// Ajuste V = m·I + b; con I en mA la pendiente queda en kΩ, por eso se divide por el factor.
function ajusteVI(filas: Fila[], kv: string, factor: number) {
  const pts = filas.filter((r) => r.i != null && r[kv] != null).map((r) => ({ x: r.i!, y: r[kv]! }))
  const reg = regresion(pts.map((p) => p.x), pts.map((p) => p.y))
  return { pts, reg, r: reg ? reg.m / factor : null }
}

function convertirAjusteEnAmperes(ajuste: ReturnType<typeof ajusteVI>, factor: number) {
  return {
    ...ajuste,
    pts: ajuste.pts.map((p) => ({ x: p.x * factor, y: p.y })),
    reg: ajuste.reg ? { ...ajuste.reg, m: ajuste.reg.m / factor } : null,
  }
}

function configVI(ajuste: ReturnType<typeof ajusteVI>, titulo: string, unidad: Unidad | 'A', ylabel: string, color: string) {
  const { pts, reg } = ajuste
  const xMax = pts.length ? Math.max(...pts.map((p) => p.x)) * 1.1 : 1
  const recta = reg ? [{ x: 0, y: reg.b }, { x: xMax, y: reg.m * xMax + reg.b }] : []
  const data: ChartData<'scatter'> = {
    datasets: [
      { label: 'Mediciones', data: pts, backgroundColor: color, borderColor: color, pointRadius: 5 },
      {
        label: reg ? `Ajuste: V = ${fmt(reg.m, 4)}·I ${reg.b >= 0 ? '+' : '−'} ${fmt(Math.abs(reg.b), 3)}  (R² = ${fmt(reg.r2, 4)})` : 'Ajuste lineal',
        data: recta,
        showLine: true,
        pointRadius: 0,
        borderColor: '#475569',
        borderDash: [6, 4],
        borderWidth: 1.5,
      },
    ],
  }
  const options: ChartOptions<'scatter'> = {
    plugins: { title: { display: true, text: titulo }, legend: { position: 'bottom', labels: { boxWidth: 12 } } },
    scales: {
      x: { title: { display: true, text: `I (${unidad})` }, min: 0 },
      y: { title: { display: true, text: ylabel }, min: 0 },
    },
  }
  return { data, options }
}

function GraficoVI({ config }: { config: ReturnType<typeof configVI> }) {
  return (
    <div className="h-72 sm:h-80">
      <Scatter plugins={[fondoBlanco]} data={config.data} options={{ ...config.options, animation: { duration: 250 } }} />
    </div>
  )
}


export default function Lab4() {
  const [grupo] = useGrupo()
  const [e, setE] = useStoredState<Estado>('fisica2:lab4', inicial)

  const sR1 = num(e.serie.r1)
  const sR2 = num(e.serie.r2)
  const pR1 = num(e.paralelo.r1)
  const pR2 = num(e.paralelo.r2)
  const factor = factorUnidad(e.unidad)
  const cols = useMemo(() => columnasOhmSerie(e.unidad), [e.unidad])

  const ohm = useMemo(() => evaluar(cols.ohm, e.ohm), [cols, e.ohm])
  const serie = useMemo(() => evaluar(cols.serie, e.serie.filas), [cols, e.serie.filas])

  // La guía pide calcular "teóricamente" la resistencia equivalente (2E y 3F): con los valores de R1 y R2,
  // que son las mismas resistencias en serie y en paralelo. Sin esos valores no hay Re teórica.
  const r1Ref = sR1 ?? pR1
  const r2Ref = sR2 ?? pR2
  const faltanR = r1Ref == null || r2Ref == null
  const serieTeo = !faltanR ? r1Ref! + r2Ref! : null
  const serieExp = promedio(serie.map((r) => r.req))
  const errSerie = errores(serieTeo, serieExp)

  const paraleloTeo = !faltanR && r1Ref! + r2Ref! !== 0 ? (r1Ref! * r2Ref!) / (r1Ref! + r2Ref!) : null
  const colsParalelo = useMemo(() => columnasParalelo(e.unidad, r1Ref, r2Ref), [e.unidad, r1Ref, r2Ref])
  const paralelo = useMemo(() => evaluar(colsParalelo, e.paralelo.filas), [colsParalelo, e.paralelo.filas])
  const paraleloExp = promedio(paralelo.map((r) => r.re))
  const errParalelo = errores(paraleloTeo, paraleloExp)

  const ajOhm = ajusteVI(ohm, 'vab', factor)
  const ajSerie = ajusteVI(serie, 'vac', factor)
  const ajParalelo = ajusteVI(paralelo, 'vac', factor)
  const grafOhm = configVI(ajOhm, 'Vab en función de I', e.unidad, 'Vab (V)', COLORES[0])
  const grafSerie = configVI(ajSerie, 'Vac en función de I (serie)', e.unidad, 'Vac (V)', COLORES[1])
  const grafParalelo = configVI(ajParalelo, 'Vac en función de I (paralelo)', e.unidad, 'Vac (V)', COLORES[2])

  const rxProm = promedio(ohm.map((r) => r.rx))
  const rxDesvio = desvio(ohm.map((r) => r.rx))

  const filasErrores = (err: ReturnType<typeof errores>): [string, string][] => [
    ['Error absoluto', err ? `${fmt(err.abs, 2)} Ω` : '—'],
    ['Error relativo', err ? fmt(err.rel, 4) : '—'],
    ['Error porcentual', err ? `${fmt(err.pct, 2)} %` : '—'],
  ]

  const armar = (): Informe => {
    const clavesCorriente = new Set(['i', 'i1', 'i2', 'isum', 'vr1', 'vr2'])
    const tabla = (titulo: string, hoja: string, c: Columna[], filas: Fila[]): Bloque => ({
      tipo: 'tabla',
      titulo,
      hoja,
      cabecera: c.map((x) => clavesCorriente.has(x.key) ? x.label.replace(/\((?:mA|A)\)/g, '(A)') : x.label),
      filas: filas
        .filter((f) => c.some((x) => !x.calc && f[x.key] != null))
        .map((f) => c.map((x) => {
          const valor = f[x.key]
          return clavesCorriente.has(x.key) && valor != null ? valor * factor : valor
        })),
    })
    const ajusteOhmEnAmperes = convertirAjusteEnAmperes(ajOhm, factor)
    const ajusteSerieEnAmperes = convertirAjusteEnAmperes(ajSerie, factor)
    const ajusteParaleloEnAmperes = convertirAjusteEnAmperes(ajParalelo, factor)
    const grafOhmInforme = configVI(ajusteOhmEnAmperes, 'Vab en función de I', 'A', 'Vab (V)', COLORES[0])
    const grafSerieInforme = configVI(ajusteSerieEnAmperes, 'Vac en función de I (serie)', 'A', 'Vac (V)', COLORES[1])
    const grafParaleloInforme = configVI(ajusteParaleloEnAmperes, 'Vac en función de I (paralelo)', 'A', 'Vac (V)', COLORES[2])
    const bloques: Bloque[] = [
      { tipo: 'titulo', texto: '1. Comprobación de la Ley de Ohm' },
      { tipo: 'texto', texto: 'Las corrientes se presentan en amperes (A). Si se cargaron en mA, se convierten automáticamente: 1 mA = 0,001 A.' },
      tabla('Tabla 1: Ley de Ohm', 'Ley de Ohm', cols.ohm, ohm),
      imagenGrafico(grafOhmInforme, 'Gráfico Vab = f(I)'),
      {
        tipo: 'pares',
        titulo: 'Resultados',
        filas: [
          ['Rx promedio ± desvío estándar', `${fmt(rxProm, 2)} ± ${fmt(rxDesvio, 2)} Ω`],
          ['R por pendiente del ajuste', `${fmt(ajOhm.r, 2)} Ω`],
          ['Ordenada al origen', `${fmt(ajOhm.reg?.b, 4)} V`],
          ['Coeficiente de determinación R²', fmt(ajOhm.reg?.r2, 5)],
        ],
      },
      { tipo: 'titulo', texto: '2. Asociación de resistencias en serie' },
      { tipo: 'pares', titulo: 'Resistencias de referencia', filas: [['R1', faltanR ? 'No cargada' : `${fmt(r1Ref, 2)} Ω`], ['R2', faltanR ? 'No cargada' : `${fmt(r2Ref, 2)} Ω`]] },
      tabla('Tabla 2: resistencias en serie', 'Serie', cols.serie, serie),
      imagenGrafico(grafSerieInforme, 'Gráfico Vac = f(I) — serie'),
      {
        tipo: 'pares',
        titulo: 'Resistencia equivalente en serie',
        filas: [
          ['Re teórica = R1 + R2', `${fmt(serieTeo, 2)} Ω`],
          ['Re experimental (promedio Vac/I)', `${fmt(serieExp, 2)} Ω`],
          ...filasErrores(errSerie),
        ],
      },
      { tipo: 'texto', texto: `C) Columna 7 (Vac) comparada con la 10 (Vab + Vbc): ${e.serie.c || '—'}` },
      { tipo: 'texto', texto: `D) Columna 8 (R1 + R2) comparada con la 9 (Vac/I): ${e.serie.d || '—'}` },
      { tipo: 'titulo', texto: '3. Asociación de resistencias en paralelo' },
      tabla('Tabla 3: resistencias en paralelo', 'Paralelo', colsParalelo, paralelo),
      imagenGrafico(grafParaleloInforme, 'Gráfico Vac = f(I) — paralelo'),
      {
        tipo: 'pares',
        titulo: 'Resistencia equivalente en paralelo',
        filas: [
          ['Re teórica = R1·R2/(R1+R2)', `${fmt(paraleloTeo, 2)} Ω`],
          ['Re experimental (promedio Vac/I)', `${fmt(paraleloExp, 2)} Ω`],
          ...filasErrores(errParalelo),
        ],
      },
      { tipo: 'texto', texto: `C) Vab y Vcd: ${e.paralelo.c || '—'}` },
      { tipo: 'texto', texto: `D) Vac y Vbd: ${e.paralelo.d || '—'}` },
      { tipo: 'texto', texto: `E) I1 + I2 y Vac/R1, Vac/R2: ${e.paralelo.e || '—'}` },
      { tipo: 'titulo', texto: '4. Errores' },
      { tipo: 'texto', texto: e.errores },
      { tipo: 'titulo', texto: '5. Conclusiones' },
      { tipo: 'texto', texto: e.conclusiones },
    ]
    return {
      numero: 4,
      tema: 'LEY DE OHM. ASOCIACIÓN DE RESISTENCIAS',
      archivo: slug(`Lab4_Ley-de-Ohm_Com-${grupo.comision}_Grupo-${grupo.grupo}`),
      bloques,
    }
  }

  const ErroresVista = ({ teo, exp, err, formula }: { teo: number | null; exp: number | null; err: ReturnType<typeof errores>; formula: string }) => (
    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      <Dato label={<>Re teórica <Tex>{formula}</Tex></>} valor={`${fmt(teo, 2)} Ω`} />
      <Dato label="Re experimental (prom. Vac/I)" valor={`${fmt(exp, 2)} Ω`} destacado />
      <Dato label="Error absoluto / relativo" valor={err ? `${fmt(err.abs, 2)} Ω / ${fmt(err.rel, 3)}` : '—'} />
      <Dato label="Error porcentual" valor={err ? `${fmt(err.pct, 2)} %` : '—'} />
    </div>
  )

  return (
    <div>
      <EncabezadoLab
        numero={4}
        tema="Ley de Ohm. Asociación de resistencias"
        objetivo="Comprobar la Ley de Ohm y verificar las fórmulas de la resistencia equivalente en serie y en paralelo."
      />

      <div className="space-y-3">
        <Seccion titulo="Fundamentos teóricos" icono="📘">
          <Prosa>
            <p>
              <b>Ley de Ohm.</b> La diferencia de potencial entre los extremos de un conductor es proporcional a la corriente que lo
              recorre; la constante es la resistencia R:
            </p>
            <Tex block>{'V = R\\,I \\qquad [R] = \\frac{[V]}{[I]} = \\frac{\\text{volt}}{\\text{ampere}} = \\Omega'}</Tex>
            <p>
              <b>Serie.</b> Por todas las resistencias circula la misma corriente y las tensiones se suman:
            </p>
            <Tex block>{'\\begin{gathered} V_{ad} = V_{ab} + V_{bc} + V_{cd} = I\\,(R_1 + R_2 + R_3) \\\\ \\Rightarrow\\; R_e = R_1 + R_2 + \\dots + R_n \\end{gathered}'}</Tex>
            <Figura src="lab4-serie.jpg" pie="Resistencias en serie" />
            <p>
              <b>Paralelo.</b> Todas tienen la misma diferencia de potencial y las corrientes se suman:
            </p>
            <Tex block>{'I = I_1 + I_2 = \\frac{V_{ab}}{R_1} + \\frac{V_{ab}}{R_2} \\;\\Rightarrow\\; \\frac{1}{R_e} = \\frac{1}{R_1} + \\frac{1}{R_2} + \\dots + \\frac{1}{R_n}'}</Tex>
            <Figura src="lab4-paralelo.jpg" pie="Resistencias en paralelo" />
          </Prosa>
        </Seccion>

        <Seccion titulo="Aplicaciones" icono="🔦">
          <PreviewCotidiano escena="ohm" />
        </Seccion>

        <Seccion titulo="Técnica operatoria" icono="🔧">
          <Prosa>
            <p>
              En cada parte se arma el circuito y <b>se pide al ayudante que lo controle antes de conectar la fuente</b>. Luego se mueve
              el cursor del reóstato R en cinco posiciones, cuidando que amperímetro y voltímetro no salgan de escala.
            </p>
          </Prosa>
          <div className="grid gap-2 sm:grid-cols-3">
            <Figura src="lab4-circuito-ohm.jpg" pie="1 · Ley de Ohm" />
            <Figura src="lab4-circuito-serie.jpg" pie="2 · Serie" />
            <Figura src="lab4-circuito-paralelo.jpg" pie="3 · Paralelo" />
          </div>
        </Seccion>

        <Tarjeta>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-medium text-slate-700">Unidad para cargar las corrientes (el informe las convierte a A):</span>
            <Chips
              opciones={[{ id: 'mA', label: 'miliampere (mA)' }, { id: 'A', label: 'ampere (A)' }]}
              valor={e.unidad}
              onChange={(unidad) => setE({ ...e, unidad })}
            />
          </div>
        </Tarjeta>

        <Tarjeta titulo="1 · Comprobación de la Ley de Ohm">
          <TablaDatos columnas={cols.ohm} filas={e.ohm} onChange={(ohm) => setE({ ...e, ohm })} tituloFila="Pos." editableFilas />
          <div className="mt-5">
            <GraficoVI config={grafOhm} />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Dato label="Rx promedio ± desvío" valor={`${fmt(rxProm, 1)} ± ${fmt(rxDesvio, 1)} Ω`} destacado />
            <Dato label="R por pendiente del ajuste" valor={`${fmt(ajOhm.r, 2)} Ω`} />
            <Dato label="R² del ajuste" valor={fmt(ajOhm.reg?.r2, 5)} />
          </div>
          <p className="mt-2 text-xs text-slate-500">Si cargás I en mA, el sistema la convierte a A para calcular R. En el informe, las tablas y los gráficos expresan I en A.</p>
        </Tarjeta>

        <Tarjeta titulo="Resistencias R1 y R2">
          <p className="mb-3 text-sm text-slate-600">
            Son las mismas en serie y en paralelo. Con estos valores se calcula teóricamente la resistencia equivalente (puntos 2E y 3F de la guía).
          </p>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,1fr)]">
            <CodigoColoresResistencia />
            <div>
              <div className="grid grid-cols-2 gap-3">
                <CampoNumero label="R1 (nominal u óhmetro)" unidad="Ω" valor={e.serie.r1} onChange={(r1) => setE({ ...e, serie: { ...e.serie, r1 } })} />
                <CampoNumero label="R2 (nominal u óhmetro)" unidad="Ω" valor={e.serie.r2} onChange={(r2) => setE({ ...e, serie: { ...e.serie, r2 } })} />
              </div>
              {faltanR && (
                <div className="mt-3">
                  <Aviso tipo="alerta">
                    Cargá el valor nominal leído por bandas o el medido con el óhmetro. Estos datos sirven para calcular las resistencias equivalentes teóricas.
                  </Aviso>
                </div>
              )}
            </div>
          </div>
        </Tarjeta>

        <Tarjeta titulo="2 · Asociación en serie">
          <p className="mb-3 text-sm text-slate-600">Las columnas están numeradas como en el cuadro de la guía.</p>
          <TablaDatos columnas={cols.serie} filas={e.serie.filas} onChange={(filas) => setE({ ...e, serie: { ...e.serie, filas } })} tituloFila="Pos." editableFilas />
          <div className="mt-5">
            <GraficoVI config={grafSerie} />
          </div>
          <ErroresVista teo={serieTeo} exp={serieExp} err={errSerie} formula="R_1+R_2" />
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <AreaTexto label="C) Compare la columna 7 (Vac) con la 10 (Vab + Vbc). ¿Qué observa? ¿Por qué?" valor={e.serie.c} onChange={(c) => setE({ ...e, serie: { ...e.serie, c } })} />
            <AreaTexto label="D) Compare la columna 8 (R1 + R2) con la 9 (Vac/I). ¿Qué observa? ¿Por qué?" valor={e.serie.d} onChange={(d) => setE({ ...e, serie: { ...e.serie, d } })} />
          </div>
        </Tarjeta>

        <Tarjeta titulo="3 · Asociación en paralelo">
          <Aviso>
            I: amperímetro A · I1: amperímetro A1 · I2: amperímetro A2. Vab, Vcd, Vac, Vbd: voltímetro entre esos puntos.
            Vac/R1 y Vac/R2 usan los valores de R1 y R2 cargados arriba.
          </Aviso>
          <div className="mt-3">
            <TablaDatos columnas={colsParalelo} filas={e.paralelo.filas} onChange={(filas) => setE({ ...e, paralelo: { ...e.paralelo, filas } })} tituloFila="Pos." editableFilas />
          </div>
          <div className="mt-5">
            <GraficoVI config={grafParalelo} />
          </div>
          <ErroresVista teo={paraleloTeo} exp={paraleloExp} err={errParalelo} formula="\tfrac{R_1R_2}{R_1+R_2}" />
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <AreaTexto label="C) ¿Qué conclusión saca de Vab y Vcd?" valor={e.paralelo.c} onChange={(c) => setE({ ...e, paralelo: { ...e.paralelo, c } })} />
            <AreaTexto label="D) ¿Qué conclusión saca de Vac y Vbd?" valor={e.paralelo.d} onChange={(d) => setE({ ...e, paralelo: { ...e.paralelo, d } })} />
            <AreaTexto label="E) ¿Qué conclusión saca de I1 + I2 y de Vac/R1, Vac/R2?" valor={e.paralelo.e} onChange={(v) => setE({ ...e, paralelo: { ...e.paralelo, e: v } })} />
          </div>
        </Tarjeta>

        <Tarjeta titulo="4 · Errores y conclusiones">
          <div className="space-y-3">
            <AreaTexto label="Lista de posibles errores" valor={e.errores} onChange={(errores) => setE({ ...e, errores })} filas={4} />
            <AreaTexto label="Conclusiones del grupo" valor={e.conclusiones} onChange={(conclusiones) => setE({ ...e, conclusiones })} filas={5} />
          </div>
        </Tarjeta>
      </div>

      <BarraExportar armar={armar} onReiniciar={() => setE(inicial())} />
    </div>
  )
}
