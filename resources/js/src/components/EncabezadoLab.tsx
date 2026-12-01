import { Link, useLocation } from 'react-router-dom'
import { useGrupo } from '../lib/grupo'
import { codigoActivo, useEstadoSincronizacion } from '../lib/sync'

export function EncabezadoLab({ numero, tema, objetivo }: { numero: number; tema: string; objetivo: string }) {
  const [g] = useGrupo()
  const estadoSync = useEstadoSincronizacion()
  const codigo = codigoActivo()
  const { pathname } = useLocation()
  return (
    <div className="mb-5">
      <div className="text-sm font-semibold uppercase tracking-wide text-utn-600">Trabajo de laboratorio Nº {numero}</div>
      <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">{tema}</h1>
      <p className="mt-2 text-slate-600">{objetivo}</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-white px-4 py-2.5 text-sm text-slate-600 shadow-sm ring-1 ring-slate-200">
        <span>
          <b>Comisión</b> {g.comision}
        </span>
        <span>
          <b>Grupo</b> {g.grupo}
        </span>
        <span className="truncate">
          <b>Docente</b> {g.docente}
        </span>
        {codigo && <span className="font-mono"><b>Código del grupo</b> {codigo}</span>}
        <span className="ml-auto text-xs text-slate-500">{estadoSync === 'sin-conexion' ? 'Sin conexión: cambios pendientes' : estadoSync === 'sincronizando' ? 'Sincronizando…' : 'Sesión compartida activa'}</span>
        <Link to={`/grupo?volver=${encodeURIComponent(pathname)}`} className="ml-auto inline-flex min-h-11 items-center font-medium text-utn-600 hover:underline">
          Editar datos
        </Link>
      </div>
    </div>
  )
}
