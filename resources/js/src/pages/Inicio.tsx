import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { SITE } from '../config'
import { grupoCompleto, nombreCarrera, useGrupo } from '../lib/grupo'
import { codigoActivo, useEstadoSincronizacion } from '../lib/sync'
import PanelUnirseGrupo from '../components/PanelUnirseGrupo'

const LABS = [
  {
    n: 1,
    titulo: 'Potencial eléctrico',
    subtitulo: 'Mapeo del campo eléctrico',
    texto: 'Líneas equipotenciales y de fuerza en una cuba con agua. Cálculo de E a partir de ΔV.',
    icono: 'pila' as const,
    color: 'from-blue-600 to-indigo-700',
  },
  {
    n: 3,
    titulo: 'Circuito RC',
    subtitulo: 'Régimen transitorio',
    texto: 'Carga y descarga de un capacitor, constante de tiempo τ y asociación serie / paralelo.',
    icono: 'capacitor' as const,
    color: 'from-amber-500 to-orange-600',
  },
  {
    n: 4,
    titulo: 'Ley de Ohm',
    subtitulo: 'Asociación de resistencias',
    texto: 'Verificación de V = R·I y resistencias equivalentes en serie y en paralelo.',
    icono: 'resistencia' as const,
    color: 'from-emerald-500 to-teal-700',
  },
]

function IconoLaboratorio({ tipo }: { tipo: 'pila' | 'capacitor' | 'resistencia' }) {
  const trazo = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

  return (
    <svg viewBox="0 0 32 32" className="h-9 w-9 drop-shadow-sm" aria-hidden="true" {...trazo}>
      {tipo === 'pila' && <>
        <rect x="7.5" y="6" width="17" height="23" rx="3" />
        <path d="M13.5 3h5v3h-5zM16 11v6m-3-3h6m-6 9h6" />
      </>}
      {tipo === 'capacitor' && <>
        <path d="M3 16h10m6 0h10M13 7v18m6-18v18" />
        <path d="M8 11v10m16-10v10" opacity=".38" />
      </>}
      {tipo === 'resistencia' && <>
        <path d="M3 16h4l3-7 5 14 5-14 3 7h6" />
      </>}
    </svg>
  )
}

export default function Inicio() {
  const [g] = useGrupo()
  const completo = grupoCompleto(g)
  const codigo = codigoActivo()
  const estadoSync = useEstadoSincronizacion()
  const { hash } = useLocation()

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
  }, [hash])

  return (
    <div className="space-y-8">
      <section className="text-center">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-4xl">{SITE.titulo}</h1>
        <p className="mx-auto mt-2 max-w-2xl text-slate-600">
          Elegí el laboratorio, cargá tus mediciones y descargá el informe editable en Word o las tablas y gráficos en Excel.
        </p>
      </section>

      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
        {completo ? (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <span className="text-base font-semibold text-slate-800">Datos del grupo</span>
            <span><b>Carrera:</b> {nombreCarrera(g)}</span>
            <span><b>Comisión:</b> {g.comision}</span>
            <span><b>Grupo:</b> {g.grupo}</span>
            <span><b>Docente:</b> {g.docente}</span>
            {codigo && <span><b>Código:</b> <span className="font-mono tracking-wide">{codigo}</span></span>}
            <Link to="/grupo" className="ml-auto font-medium text-utn-600 hover:underline">Editar</Link>
          </div>
        ) : (
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <div className="flex-1">
              <div className="font-semibold text-slate-800">Antes de empezar</div>
              <div className="text-sm text-slate-600">Cargá los datos del grupo para incluirlos en el encabezado de los archivos.</div>
            </div>
            <Link to="/grupo" className="rounded-xl bg-utn-700 px-4 py-2.5 font-semibold text-white hover:bg-utn-800">
              Cargar datos del grupo
            </Link>
          </div>
        )}
      </section>

      {!codigo && <PanelUnirseGrupo />}

      <p className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-900">
        {codigo ? 'Los cambios se guardan y se comparten con quienes ingresen el código del grupo. La sesión vence tras 12 horas sin actividad.' : 'Creá un grupo para obtener su código. Los compañeros pueden ingresar ese código desde otros dispositivos y continuar con las mismas mediciones.'}
        {estadoSync === 'sin-conexion' && <span className="ml-1 font-semibold">No hay conexión con el servidor; revisá la conexión antes de cerrar.</span>}
      </p>

      <section className="grid gap-4 sm:grid-cols-3">
        {LABS.map((l) => (
          <Link
            key={l.n}
            to={`/lab/${l.n}`}
            className={`group flex flex-col rounded-2xl bg-gradient-to-br ${l.color} p-5 text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg`}
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wide">Laboratorio {l.n}</span>
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/15 shadow-inner shadow-white/10" aria-hidden>
                <IconoLaboratorio tipo={l.icono} />
              </span>
            </div>
            <div className="mt-4 text-xl font-bold">{l.titulo}</div>
            <div className="text-sm font-medium text-white/80">{l.subtitulo}</div>
            <p className="mt-3 flex-1 text-sm text-white/90">{l.texto}</p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold">
              Comenzar <span className="transition group-hover:translate-x-1">→</span>
            </span>
          </Link>
        ))}
      </section>

      <section id="encuesta" className="scroll-mt-4 rounded-2xl bg-white p-5 text-center shadow-sm ring-1 ring-slate-200">
        <h2 className="text-xl font-bold text-slate-800">Encuesta para mejorar el sistema</h2>
        <p className="mx-auto mt-1 max-w-xl text-slate-600">
          Tu opinión nos ayuda a mejorar los laboratorios. Son menos de dos minutos.
        </p>
        {SITE.formularioCalificacion ? (
          <a
            href={SITE.formularioCalificacion}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-block rounded-xl bg-yellow-400 px-5 py-2.5 font-semibold text-utn-800 hover:bg-yellow-300"
          >
            Abrir encuesta
          </a>
        ) : (
          <span className="mt-4 inline-block cursor-not-allowed rounded-xl bg-slate-200 px-5 py-2.5 font-semibold text-slate-500">
            Encuesta disponible próximamente
          </span>
        )}
      </section>
    </div>
  )
}
