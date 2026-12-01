import { useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CARRERA_CORTA, CARRERAS, grupoCompleto, useGrupo, type DatosGrupo as Datos } from '../lib/grupo'
import { codigoActivo, crearSesion, unirseASesion } from '../lib/sync'

const estiloInput =
  'w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base focus:border-utn-600 focus:outline-none focus:ring-2 focus:ring-utn-100'

function Campo({ label, obligatorio, children }: { label: string; obligatorio?: boolean; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">
        {label} {obligatorio && <span className="text-red-500">*</span>}
      </span>
      {children}
    </label>
  )
}

export default function DatosGrupo() {
  const [guardado, setGuardado] = useGrupo()
  // Si quedó guardada una carrera que ya no está en la lista, se pide elegir de nuevo.
  const [g, setG] = useState<Datos>(() => (CARRERAS.includes(guardado.carrera) ? guardado : { ...guardado, carrera: '' }))
  const [intentado, setIntentado] = useState(false)
  const [codigo, setCodigo] = useState(() => codigoActivo())
  const [codigoIngresado, setCodigoIngresado] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const volver = params.get('volver')

  const set = (k: keyof Datos) => (e: { target: { value: string } }) => setG({ ...g, [k]: e.target.value })
  const setCarrera = (e: { target: { value: string } }) =>
    setG({ ...g, carrera: e.target.value, carreraOtra: e.target.value === 'Otro' ? g.carreraOtra ?? '' : '' })
  const falta = (v: string) => intentado && v.trim() === ''

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    setIntentado(true)
    if (!grupoCompleto(g)) return
    setOcupado(true)
    setError('')
    try {
      if (codigo) setGuardado(g)
      else setCodigo(await crearSesion(g))
      navigate(volver && volver.startsWith('/lab/') ? volver : '/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el grupo.')
    } finally {
      setOcupado(false)
    }
  }

  const unirse = async (e: FormEvent) => {
    e.preventDefault()
    setOcupado(true)
    setError('')
    try {
      const sesion = await unirseASesion(codigoIngresado)
      setCodigo(sesion.codigo)
      navigate(volver && volver.startsWith('/lab/') ? volver : '/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo recuperar el grupo.')
    } finally {
      setOcupado(false)
    }
  }

  const borde = (v: string) => (falta(v) ? ' border-red-400 ring-2 ring-red-100' : '')

  return (
    <div className="mx-auto max-w-xl space-y-4">
    <form onSubmit={unirse} className="rounded-2xl bg-blue-50 p-5 shadow-sm ring-1 ring-blue-100">
      <h2 className="font-bold text-slate-900">¿Ya empezaron en otro dispositivo?</h2>
      <p className="mt-1 text-sm text-slate-600">Ingresá el código del grupo para recuperar sus mediciones y continuar donde quedaron.</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input aria-label="Código del grupo" autoCapitalize="characters" value={codigoIngresado} onChange={(e) => setCodigoIngresado(e.target.value.toUpperCase())} placeholder="XXXX-XXXX-XXXX" className={estiloInput + ' font-mono uppercase tracking-wider'} />
        <button type="submit" disabled={ocupado || codigoIngresado.replace(/[^A-Z0-9]/g, '').length < 12} className="shrink-0 rounded-xl bg-utn-700 px-4 py-2.5 font-semibold text-white hover:bg-utn-800 disabled:opacity-50">Unirse al grupo</button>
      </div>
    </form>

    <form onSubmit={enviar} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
      <h1 className="text-xl font-bold text-slate-900">{codigo ? 'Datos del grupo actual' : 'Crear un grupo nuevo'}</h1>
      <p className="mt-1 text-sm text-slate-600">
        Los cambios se guardan automáticamente y se comparten con quienes usen el código. La sesión vence luego de 12 horas sin actividad.
      </p>
      {codigo && <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-utn-50 px-3 py-2 text-sm text-utn-900"><b>Código para compartir:</b><span className="font-mono font-bold tracking-wider">{codigo}</span><button type="button" onClick={() => void navigator.clipboard?.writeText(codigo)} className="ml-auto min-h-11 rounded-lg bg-white px-3 py-1.5 font-medium ring-1 ring-utn-200">Copiar código</button></div>}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Campo label="Carrera" obligatorio>
            <select value={g.carrera} onChange={setCarrera} className={estiloInput + ' bg-white' + borde(g.carrera)}>
              <option value="" disabled>
                Elegí tu carrera
              </option>
              {CARRERAS.map((c) => (
                <option key={c} value={c}>
                  {CARRERA_CORTA[c] ?? c}
                </option>
              ))}
            </select>
          </Campo>
        </div>
        {g.carrera === 'Otro' && (
          <div className="sm:col-span-2">
            <Campo label="Especificá tu carrera" obligatorio>
              <input
                maxLength={160}
                value={g.carreraOtra ?? ''}
                onChange={set('carreraOtra')}
                placeholder="Nombre de la carrera"
                className={estiloInput + borde(g.carreraOtra ?? '')}
              />
            </Campo>
          </div>
        )}
        <Campo label="Comisión" obligatorio>
          <input value={g.comision} onChange={set('comision')} className={estiloInput + borde(g.comision)} />
        </Campo>
        <Campo label="Grupo Nº" obligatorio>
          <input value={g.grupo} onChange={set('grupo')} className={estiloInput + borde(g.grupo)} />
        </Campo>
        <div className="sm:col-span-2">
          <Campo label="Docente" obligatorio>
            <input value={g.docente} onChange={set('docente')} className={estiloInput + borde(g.docente)} />
          </Campo>
        </div>
        <Campo label="Fecha">
          <input type="date" value={g.fecha} onChange={set('fecha')} className={estiloInput} />
        </Campo>
        <div className="sm:col-span-2">
          <Campo label="Integrantes (uno por línea)">
            <textarea rows={4} value={g.integrantes} onChange={set('integrantes')} className={estiloInput} placeholder={'Apellido, Nombre\nApellido, Nombre'} />
          </Campo>
        </div>
      </div>

      {intentado && !grupoCompleto(g) && (
        <p className="mt-4 text-sm text-red-600">Completá los campos marcados con *.</p>
      )}
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <button type="submit" disabled={ocupado} className="mt-6 w-full rounded-xl bg-utn-700 px-4 py-3 font-semibold text-white hover:bg-utn-800 disabled:opacity-60">
        {ocupado ? 'Conectando…' : codigo ? (volver ? 'Guardar datos y volver al laboratorio' : 'Guardar datos del grupo') : 'Crear grupo y empezar'}
      </button>
    </form>
    </div>
  )
}
